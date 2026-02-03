import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

import { AuthService } from './auth.service';
import { CurrentUser } from './decorators';
import { LoginDto } from './dto';
import { JwtAuthGuard } from './guards';
import { type AuthenticatedUser } from './interfaces';

const COOKIE_NAME = 'access_token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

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
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    res.cookie(
      COOKIE_NAME,
      result.accessToken,
      this.getCookieOptions({ maxAge: COOKIE_MAX_AGE }),
    );
    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE_NAME, this.getCookieOptions());
    return { message: 'Logged out successfully' };
  }

  @Get('session')
  @UseGuards(JwtAuthGuard)
  getSession(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
