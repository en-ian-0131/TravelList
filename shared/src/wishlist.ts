export const wishlistTypes = ['COUNTRY', 'CITY', 'ATTRACTION', 'RESTAURANT'] as const;
export const wishlistStatuses = ['WANT_TO_GO', 'PLANNED', 'VISITED'] as const;

/** 1 低、2 中、3 高 */
export const wishlistPriorities = [1, 2, 3] as const;
export const DEFAULT_WISHLIST_PRIORITY = 2;

export type WishlistType = (typeof wishlistTypes)[number];
export type WishlistStatus = (typeof wishlistStatuses)[number];
export type WishlistPriority = (typeof wishlistPriorities)[number];
