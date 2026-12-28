import type { CookieOptions } from 'express';

export const AUTH_COOKIE_NAME = 'access_token';

/** 清除 cookie 時的屬性必須與設定時相同，否則瀏覽器不會刪除。 */
export function authCookieOptions(isProduction: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/api' };
}
