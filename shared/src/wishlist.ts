import { z } from 'zod';
import { idParamSchema, nullableText } from './common.js';
import { countryCodes } from './country.js';

export const wishlistTypes = ['COUNTRY', 'CITY', 'ATTRACTION', 'RESTAURANT'] as const;
export const wishlistStatuses = ['WANT_TO_GO', 'PLANNED', 'VISITED'] as const;
export const wishlistSortFields = ['createdAt', 'priority', 'plannedDate', 'name'] as const;

/** 1 低、2 中、3 高 */
export const wishlistPriorities = [1, 2, 3] as const;
export const DEFAULT_WISHLIST_PRIORITY = 2;

/** 查詢參數 collectionId 使用這個值表示「未分類」 */
export const UNCATEGORIZED = 'none';

export const CITY_REQUIRED_MESSAGE = '請輸入城市';

export type WishlistType = (typeof wishlistTypes)[number];
export type WishlistStatus = (typeof wishlistStatuses)[number];
export type WishlistPriority = (typeof wishlistPriorities)[number];
export type WishlistSortField = (typeof wishlistSortFields)[number];

/** 類型是「國家」時沒有城市，其他類型都必須填寫。 */
export function isCityRequired(type: WishlistType): boolean {
  return type !== 'COUNTRY';
}

const countryCodeSchema = z.enum(countryCodes, { error: '請選擇國家' });

function isHttpsUrl(value: string): boolean {
  return /^https:\/\//i.test(value) && URL.canParse(value);
}

// 這裡不寫預設值：.partial() 會保留預設值，讓 PATCH 改到沒有傳的欄位
const fields = {
  type: z.enum(wishlistTypes, { error: '請選擇類型' }),
  name: z.string().trim().min(1, '請輸入名稱').max(100, '名稱最多 100 個字'),
  countryCode: countryCodeSchema,
  city: nullableText('城市', 100),
  address: nullableText('地址', 255),
  description: nullableText('描述', 2000),
  note: nullableText('備註', 2000),
  imageUrl: z
    .string()
    .trim()
    .max(2048, '照片網址最多 2048 個字')
    .refine((value) => value === '' || isHttpsUrl(value), {
      error: '照片網址必須以 https:// 開頭',
    })
    .transform((value) => (value === '' ? null : value))
    .nullable(),
  budget: z
    .int('預算必須是整數')
    .min(0, '預算不可小於 0')
    .max(99_999_999, '預算最多 99,999,999')
    .nullable(),
  // MySQL 的 DATE 從西元 1000 年開始支援
  plannedDate: z.iso
    .date('請輸入有效的日期')
    .refine((value) => value >= '1000-01-01', { error: '請輸入有效的日期' })
    .nullable(),
  status: z.enum(wishlistStatuses, { error: '請選擇狀態' }),
  priority: z.literal(wishlistPriorities, { error: '請選擇優先順序' }),
  collectionId: z.int().min(1).nullable(),
};

export const createWishlistItemSchema = z
  .strictObject({
    type: fields.type,
    name: fields.name,
    countryCode: fields.countryCode,
    city: fields.city.optional(),
    address: fields.address.optional(),
    description: fields.description.optional(),
    note: fields.note.optional(),
    imageUrl: fields.imageUrl.optional(),
    budget: fields.budget.optional(),
    plannedDate: fields.plannedDate.optional(),
    status: fields.status.default('WANT_TO_GO'),
    priority: fields.priority.default(DEFAULT_WISHLIST_PRIORITY),
    collectionId: fields.collectionId.optional(),
  })
  .refine((item) => !isCityRequired(item.type) || Boolean(item.city), {
    path: ['city'],
    error: CITY_REQUIRED_MESSAGE,
    // 預設要等其他欄位都正確才會執行；這樣設定可以一次顯示所有錯誤
    when: ({ value }) => fields.type.safeParse((value as { type?: unknown } | null)?.type).success,
  });

/** 城市規則需要對照資料庫中的現有資料，由後端 Service 檢查。 */
export const updateWishlistItemSchema = z.strictObject(fields).partial();

export const wishlistItemSchema = z.object({
  id: z.int(),
  type: z.enum(wishlistTypes),
  name: z.string(),
  countryCode: z.string(),
  city: z.string().nullable(),
  address: z.string().nullable(),
  description: z.string().nullable(),
  note: z.string().nullable(),
  imageUrl: z.string().nullable(),
  budget: z.int().nullable(),
  plannedDate: z.string().nullable(),
  status: z.enum(wishlistStatuses),
  priority: z.literal(wishlistPriorities),
  collection: z.object({ id: z.int(), name: z.string() }).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const wishlistQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  keyword: z.string().trim().max(100, '關鍵字最多 100 個字').optional(),
  status: z.enum(wishlistStatuses).optional(),
  type: z.enum(wishlistTypes).optional(),
  countryCode: countryCodeSchema.optional(),
  priority: z.coerce.number().pipe(z.literal(wishlistPriorities)).optional(),
  collectionId: z
    .union([z.literal(UNCATEGORIZED), idParamSchema], { error: '清單 id 有誤' })
    .optional(),
  sortBy: z.enum(wishlistSortFields).default('createdAt'),
  order: z.enum(['ASC', 'DESC']).default('DESC'),
});

export const wishlistPageSchema = z.object({
  items: z.array(wishlistItemSchema),
  meta: z.object({
    page: z.int(),
    limit: z.int(),
    total: z.int(),
    totalPages: z.int(),
  }),
});

export type CreateWishlistItemInput = z.infer<typeof createWishlistItemSchema>;
export type UpdateWishlistItemInput = z.infer<typeof updateWishlistItemSchema>;
export type WishlistItem = z.infer<typeof wishlistItemSchema>;
export type WishlistQuery = z.infer<typeof wishlistQuerySchema>;
export type WishlistPage = z.infer<typeof wishlistPageSchema>;
