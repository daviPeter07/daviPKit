import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import type { User } from '../../generated/prisma/client.js';
import { env } from '../../shared/env.js';
import { type Login, login } from './auth.schemas.js';
import { AuthService, SESSION_COOKIE, SESSION_MS, toProfile, TooManyAttempts } from './auth.service.js';
import { CurrentUser, Public, SignedIn } from './permissions.js';

// JavaScript cannot read it, other sites cannot send it with a form, and in
// production it only travels over HTTPS.
const cookie: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: login }) body: Login, @Res({ passthrough: true }) response: Response) {
    try {
      const { user, token } = await this.auth.login(body);
      response.cookie(SESSION_COOKIE, token, { ...cookie, maxAge: SESSION_MS });
      return toProfile(user);
    } catch (error) {
      if (error instanceof TooManyAttempts) response.header('Retry-After', String(error.retryAfter));
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.cookies[SESSION_COOKIE]);
    response.clearCookie(SESSION_COOKIE, cookie);
  }

  @SignedIn()
  @Get('me')
  me(@CurrentUser() user: User) {
    return toProfile(user);
  }
}
