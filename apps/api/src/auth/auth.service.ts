import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import { AppUnauthorizedException } from '../common/exceptions/app.exception';
import { PrismaService } from '../prisma';
import { UserService } from '../user';

import { type LoginDto } from './dto';
import { type AuthenticatedUser, type JwtPayload } from './interfaces';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private jsonDisplayName(obj: unknown, locale = 'vi'): string {
    const n = obj as Record<string, string> | null;
    if (!n) return '';
    return n[locale] ?? n['vi'] ?? n['en'] ?? Object.values(n)[0] ?? '';
  }

  private validateUserStatus(user: {
    isActive: boolean;
    tenant: { isActive: boolean };
  }) {
    if (!user.isActive) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.LOGIN_USER_INACTIVE);
    }

    if (!user.tenant.isActive) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.LOGIN_TENANT_INACTIVE);
    }
  }

  private async verifyPassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  private extractPermissions(
    userRoles: Array<{
      role: {
        rolePermissions: Array<{
          permission: { resource: string; action: string };
        }>;
      };
    }>,
  ) {
    const permissions = userRoles.flatMap((ur) =>
      ur.role.rolePermissions.map(
        (rp) => `${rp.permission.resource}:${rp.permission.action}`,
      ),
    );
    return [...new Set(permissions)];
  }

  async login(dto: LoginDto) {
    const user = await this.userService.findByEmailGlobal(dto.email);

    if (!user) {
      throw new AppUnauthorizedException(
        MESSAGE_KEYS.LOGIN_INVALID_CREDENTIALS,
      );
    }

    this.validateUserStatus(user);

    const isPasswordValid = await this.verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AppUnauthorizedException(
        MESSAGE_KEYS.LOGIN_INVALID_CREDENTIALS,
      );
    }

    const roles = user.userRoles.map((ur) =>
      this.jsonDisplayName(ur.role.name),
    );
    const permissions = this.extractPermissions(user.userRoles);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roles,
      permissions,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshTokenExpiresIn =
      this.configService.get<string>('REFRESH_TOKEN_EXPIRES_IN') || '7d';
    const refreshTokenValue = randomBytes(32).toString('hex');
    const refreshTokenExpiresAt = new Date();
    refreshTokenExpiresAt.setDate(
      refreshTokenExpiresAt.getDate() +
        (refreshTokenExpiresIn === '7d' ? 7 : 30),
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenValue,
        expiresAt: refreshTokenExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: user.tenantId,
        tenantName: this.jsonDisplayName(user.tenant.name),
        roles,
        permissions,
      },
    };
  }

  async validateJwtPayload(payload: JwtPayload): Promise<AuthenticatedUser> {
    const expiresAt = payload.exp
      ? new Date(payload.exp * 1000).toISOString()
      : undefined;
    return {
      id: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      roles: payload.roles,
      permissions: payload.permissions,
      exp: payload.exp,
      expiresAt,
    };
  }

  private async validateRefreshTokenAndGetUser(refreshToken: string) {
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: {
            tenant: true,
            userRoles: {
              include: {
                role: {
                  include: {
                    rolePermissions: {
                      include: {
                        permission: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!tokenRecord) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.SESSION_INVALID_TOKEN);
    }

    if (tokenRecord.revokedAt) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.SESSION_TOKEN_REVOKED);
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.SESSION_TOKEN_EXPIRED);
    }

    const user = tokenRecord.user;
    if (!user.isActive || !user.tenant.isActive) {
      throw new AppUnauthorizedException(MESSAGE_KEYS.SESSION_USER_INACTIVE);
    }

    return user;
  }

  private createAccessToken(user: {
    id: string;
    email: string;
    tenantId: string;
    userRoles: Array<{
      role: {
        name: unknown;
        rolePermissions: Array<{
          permission: { resource: string; action: string };
        }>;
      };
    }>;
  }): {
    accessToken: string;
    expiresAt: string;
    roles: string[];
    permissions: string[];
  } {
    const roles = user.userRoles.map((ur) =>
      this.jsonDisplayName(ur.role.name),
    );
    const permissions = this.extractPermissions(
      user.userRoles as Array<{
        role: {
          rolePermissions: Array<{
            permission: { resource: string; action: string };
          }>;
        };
      }>,
    );

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roles,
      permissions,
    };

    const accessToken = this.jwtService.sign(payload);
    const decoded = this.jwtService.decode(accessToken) as JwtPayload;
    const expiresAt = decoded.exp
      ? new Date(decoded.exp * 1000).toISOString()
      : new Date(Date.now() + 15 * 60 * 1000).toISOString();

    return { accessToken, expiresAt, roles, permissions };
  }

  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: string;
  }> {
    const user = await this.validateRefreshTokenAndGetUser(refreshToken);
    const { accessToken, expiresAt } = this.createAccessToken(user);
    return { accessToken, expiresAt };
  }

  async refreshAccessTokenAndGetUser(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: string;
    user: {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
      tenantId: string;
      tenantName: string;
      roles: string[];
      permissions: string[];
    };
  }> {
    const user = await this.validateRefreshTokenAndGetUser(refreshToken);
    const { accessToken, expiresAt, roles, permissions } =
      this.createAccessToken(user);

    return {
      accessToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: user.tenantId,
        tenantName: this.jsonDisplayName(user.tenant.name),
        roles,
        permissions,
      },
    };
  }

  async revokeRefreshToken(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { token: refreshToken, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
