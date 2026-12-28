import type { WishlistQuery } from '@travellist/shared';

/** 陣列前段相同的 key 可以一起失效，例如 wishlist.all 包含所有列表與詳情。 */
export const queryKeys = {
  currentUser: ['current-user'] as const,
  collections: ['collections'] as const,
  dashboard: ['dashboard'] as const,
  wishlist: {
    all: ['wishlist'] as const,
    lists: ['wishlist', 'list'] as const,
    list: (query: WishlistQuery) => ['wishlist', 'list', query] as const,
    detail: (id: number) => ['wishlist', 'detail', id] as const,
  },
};
