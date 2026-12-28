import type { WishlistItem } from '@travellist/shared';
import type { WishlistItemEntity } from './wishlist-item.entity.js';

/** 把資料庫的資料轉成 API 格式。查詢時必須一併載入 collection。 */
export function toWishlistItem(entity: WishlistItemEntity): WishlistItem {
  const { collection } = entity;
  return {
    id: entity.id,
    type: entity.type,
    name: entity.name,
    countryCode: entity.countryCode,
    city: entity.city,
    address: entity.address,
    description: entity.description,
    note: entity.note,
    imageUrl: entity.imageUrl,
    budget: entity.budget,
    plannedDate: entity.plannedDate,
    status: entity.status,
    priority: entity.priority,
    collection: collection && { id: collection.id, name: collection.name },
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}
