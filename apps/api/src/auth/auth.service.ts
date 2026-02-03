import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UserService } from '../user';

import { type LoginDto } from './dto';
import { type AuthenticatedUser, type JwtPayload } from './interfaces';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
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

    return {
      accessToken: this.jwtService.sign(payload),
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
    return {
      id: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      roles: payload.roles,
      permissions: payload.permissions,
    };
  }
}
