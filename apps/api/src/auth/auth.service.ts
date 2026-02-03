import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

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

  private validateUserStatus(user: {
    isActive: boolean;
    tenant: { isActive: boolean };
  }) {
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    if (!user.tenant.isActive) {
      throw new UnauthorizedException('Restaurant is inactive');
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
      throw new UnauthorizedException('Invalid credentials');
    }

    this.validateUserStatus(user);

    const isPasswordValid = await this.verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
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
        tenantName: user.tenant.name,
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

  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: string;
  }> {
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
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (tokenRecord.revokedAt) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    const user = tokenRecord.user;
    if (!user.isActive || !user.tenant.isActive) {
      throw new UnauthorizedException('User or tenant is inactive');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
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
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (tokenRecord.revokedAt) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    const user = tokenRecord.user;
    if (!user.isActive || !user.tenant.isActive) {
      throw new UnauthorizedException('User or tenant is inactive');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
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

    return {
      accessToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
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
