import { z } from 'zod';

/** 網址中的 id。網址參數都是字串，所以先轉成數字再驗證。 */
export const idParamSchema = z.coerce.number({ error: 'id 必須是正整數' }).int().min(1);

/** 選填文字：去除頭尾空白，空字串視為沒有填寫（null）。 */
export function nullableText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label}最多 ${maxLength} 個字`)
    .transform((value) => (value === '' ? null : value))
    .nullable();
}
