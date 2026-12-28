import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email 最多 254 個字')
  .pipe(z.email('請輸入有效的 email'));

const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `密碼至少 ${PASSWORD_MIN_LENGTH} 個字元`)
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES, {
    error: `密碼最多 ${PASSWORD_MAX_BYTES} 個位元組（一個中文字約 3 個）`,
  });

export const registerSchema = z.strictObject({
  email: emailSchema,
  username: z.string().trim().min(1, '請輸入使用者名稱').max(50, '使用者名稱最多 50 個字'),
  password: newPasswordSchema,
});

/** 登入不檢查密碼長度規則，否則日後規則改變會讓既有使用者無法登入。 */
export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1, '請輸入密碼'),
});

export const userSchema = z.object({
  id: z.int(),
  email: z.string(),
  username: z.string(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type User = z.infer<typeof userSchema>;
