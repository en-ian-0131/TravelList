import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** 標記不需要登入的 API。沒有標記的 API 一律需要登入。 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
