import type { WishlistPriority, WishlistStatus, WishlistType } from '@travellist/shared';

export const typeLabels: Record<WishlistType, string> = {
  COUNTRY: '國家',
  CITY: '城市',
  ATTRACTION: '景點',
  RESTAURANT: '餐廳',
};

export const statusLabels: Record<WishlistStatus, string> = {
  WANT_TO_GO: '想去',
  PLANNED: '已規劃',
  VISITED: '已完成',
};

export const priorityLabels: Record<WishlistPriority, string> = { 1: '低', 2: '中', 3: '高' };

/** 對應 MUI theme 的顏色 */
export const statusColors: Record<WishlistStatus, string> = {
  WANT_TO_GO: 'primary.main',
  PLANNED: 'warning.main',
  VISITED: 'success.main',
};
