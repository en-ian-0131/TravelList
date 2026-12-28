import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * 以「IP + email」計算登入次數。
 * 只用 IP 會讓同一個網路的人互相影響；只用 email 則任何人都能鎖住別人的帳號。
 */
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: Request): Promise<string> {
    // Guard 在驗證之前執行，所以 body 可能是任何內容
    const body = request.body as { email?: unknown } | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    return Promise.resolve(`${request.ip}|${email}`);
  }
}
