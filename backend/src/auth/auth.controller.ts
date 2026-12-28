import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  loginSchema,
  registerSchema,
  userSchema,
  type LoginInput,
  type RegisterInput,
  type User,
} from '@travellist/shared';
import type { Response } from 'express';
import type { Env } from '../config/env.js';
import { AUTH_COOKIE_NAME, authCookieOptions } from './auth.cookie.js';
import { AuthService } from './auth.service.js';
import { CurrentUserId } from './current-user-id.decorator.js';
import { LoginThrottlerGuard } from './login-throttler.guard.js';
import { Public } from './public.decorator.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: '註冊並登入' })
  @ApiCreatedResponse({ standardSchema: userSchema })
  @SerializeOptions({ schema: userSchema })
  async register(
    @Body({ schema: registerSchema }) input: RegisterInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const user = await this.authService.register(input);
    await this.setAuthCookie(response, user.id);
    return user;
  }

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '登入' })
  @ApiOkResponse({ standardSchema: userSchema })
  @SerializeOptions({ schema: userSchema })
  async login(
    @Body({ schema: loginSchema }) input: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const user = await this.authService.login(input);
    await this.setAuthCookie(response, user.id);
    return user;
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '登出' })
  @ApiNoContentResponse()
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(AUTH_COOKIE_NAME, this.cookieOptions());
  }

  @Get('me')
  @ApiOperation({ summary: '目前登入的使用者' })
  @ApiOkResponse({ standardSchema: userSchema })
  @SerializeOptions({ schema: userSchema })
  me(@CurrentUserId() userId: number): Promise<User> {
    return this.authService.getCurrentUser(userId);
  }

  private async setAuthCookie(response: Response, userId: number): Promise<void> {
    response.cookie(AUTH_COOKIE_NAME, await this.authService.signToken(userId), {
      ...this.cookieOptions(),
      maxAge: this.config.get('JWT_EXPIRES_IN_DAYS', { infer: true }) * DAY_IN_MS,
    });
  }

  private cookieOptions() {
    return authCookieOptions(this.config.get('NODE_ENV', { infer: true }) === 'production');
  }
}
