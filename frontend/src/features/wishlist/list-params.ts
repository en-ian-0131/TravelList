import { wishlistQuerySchema, type WishlistQuery } from '@travellist/shared';

const defaults = wishlistQuerySchema.parse({});
const fieldNames = Object.keys(wishlistQuerySchema.shape) as (keyof WishlistQuery)[];
const NON_FILTERS: (keyof WishlistQuery)[] = ['page', 'limit', 'sortBy', 'order'];

/** 從網址讀取查詢條件。逐欄驗證，某個參數有誤時只忽略該參數，不讓整頁失敗。 */
export function parseListParams(params: URLSearchParams): WishlistQuery {
  const entries = fieldNames.flatMap((name) => {
    const result = wishlistQuerySchema.shape[name].safeParse(params.get(name) ?? undefined);
    return result.success && result.data !== undefined && result.data !== ''
      ? [[name, result.data]]
      : [];
  });
  return { ...defaults, ...(Object.fromEntries(entries) as Partial<WishlistQuery>) };
}

/** 轉成網址參數。省略空值與預設值，讓網址保持簡短。 */
export function toListParams(query: WishlistQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const name of fieldNames) {
    const value = query[name];
    if (value !== undefined && value !== '' && value !== defaults[name]) {
      params.set(name, String(value));
    }
  }
  return params;
}

export function countActiveFilters(query: WishlistQuery): number {
  return fieldNames.filter((name) => !NON_FILTERS.includes(name) && query[name]).length;
}
