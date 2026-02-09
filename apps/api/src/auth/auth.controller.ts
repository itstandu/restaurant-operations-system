import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import { AppUnauthorizedException } from '../common/exceptions/app.exception';

import { AuthService } from './auth.service';
import { LoginDto } from './dto';

const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token';
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getCookieOptions(extra?: { maxAge?: number }) {
    const isProduction = this.configService.get('NODE_ENV') === 'production';
    const cookieSecure = this.configService.get<string>('COOKIE_SECURE');
    const secure =
      cookieSecure !== undefined ? cookieSecure === 'true' : isProduction;
    return {
      httpOnly: true,
      secure,
      sameSite: 'lax' as const,
      path: '/',
      ...extra,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Login' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      result.refreshToken,
      this.getCookieOptions({ maxAge: REFRESH_TOKEN_MAX_AGE }),
    );
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout' })
  async logout(
    @Res({ passthrough: true }) res: Response,
    @Body() body?: { refreshToken?: string },
  ) {
    const refreshToken =
      body?.refreshToken || res.req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
    if (refreshToken && typeof refreshToken === 'string') {
      await this.authService.revokeRefreshToken(refreshToken);
    }
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.getCookieOptions());
    return {
      success: true,
      messageKey: MESSAGE_KEYS.LOGOUT_SUCCESS,
    };
  }

  @Post('session')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get session' })
  async getSession(
    @Res({ passthrough: true }) res: Response,
    @Body() body?: { refreshToken?: string },
  ) {
    const refreshToken =
      body?.refreshToken || res.req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
    if (!refreshToken || typeof refreshToken !== 'string') {
      throw new AppUnauthorizedException(MESSAGE_KEYS.SESSION_REFRESH_REQUIRED);
    }
    const result =
      await this.authService.refreshAccessTokenAndGetUser(refreshToken);
    return {
      accessToken: result.accessToken,
      expiresAt: result.expiresAt,
      user: result.user,
    };
  }
}
