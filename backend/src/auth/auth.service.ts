import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { LoginInput, RegisterInput } from '@travellist/shared';
import argon2 from 'argon2';
import { z } from 'zod';
import { AppException } from '../common/app-exception.js';
import type { Env } from '../config/env.js';
import type { UserEntity } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';

/** JWT 規範的 sub 是字串，這裡轉回數字 id。 */
const tokenPayloadSchema = z.object({
  sub: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number),
});

@Injectable()
export class AuthService {
  /** 帳號不存在時用來比對的雜湊，讓回應時間與密碼錯誤時相近。 */
  private readonly dummyHash = argon2.hash('not-a-real-password');

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async register(input: RegisterInput): Promise<UserEntity> {
    if (!this.config.get('REGISTRATION_ENABLED', { infer: true })) {
      throw new AppException(HttpStatus.FORBIDDEN, 'REGISTRATION_DISABLED', '目前不開放註冊');
    }
    return this.users.create({
      email: input.email,
      username: input.username,
      passwordHash: await argon2.hash(input.password),
    });
  }

  async login(input: LoginInput): Promise<UserEntity> {
    const user = await this.users.findForLogin(input.email);
    const hash = user?.passwordHash ?? (await this.dummyHash);
    const passwordMatches = await argon2.verify(hash, input.password);
    if (!user || !passwordMatches) {
      throw new AppException(HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS', 'Email 或密碼錯誤');
    }
    return user;
  }

  async getCurrentUser(userId: number): Promise<UserEntity> {
    const user = await this.users.findById(userId);
    // token 仍有效，但帳號已被刪除
    if (!user) throw AppException.unauthenticated();
    return user;
  }

  signToken(userId: number): Promise<string> {
    return this.jwt.signAsync({ sub: String(userId) });
  }

  /** 回傳使用者 id；token 缺少、過期或被竄改時回傳 null。 */
  async verifyToken(token: unknown): Promise<number | null> {
    if (typeof token !== 'string') return null;
    try {
      return tokenPayloadSchema.parse(await this.jwt.verifyAsync(token)).sub;
    } catch {
      return null;
    }
  }
}
