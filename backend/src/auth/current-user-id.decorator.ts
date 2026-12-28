import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.guard.js';

/** 取得目前登入者的 id。值來自已驗證的 token，不是使用者輸入。 */
export const CurrentUserId = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { userId } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  // 只會發生在 @Public() 的 API 誤用這個 decorator；直接失敗，不讓 undefined 進入查詢條件
  if (userId === undefined) throw new Error('CurrentUserId 只能用在需要登入的 API');
  return userId;
});
