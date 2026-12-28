import {
  DEFAULT_WISHLIST_PRIORITY,
  type createWishlistItemSchema,
  type WishlistItem,
} from '@travellist/shared';
import type { z } from 'zod';

/** 表單輸入中的內容；送出時由 schema 轉成 API 格式（例如空字串變成 null）。 */
export type WishlistFormValues = z.input<typeof createWishlistItemSchema>;

export const formFieldNames = [
  'type',
  'name',
  'countryCode',
  'city',
  'address',
  'description',
  'note',
  'imageUrl',
  'budget',
  'plannedDate',
  'status',
  'priority',
  'collectionId',
] as const satisfies (keyof WishlistFormValues)[];

export const emptyFormValues: WishlistFormValues = {
  type: 'ATTRACTION',
  name: '',
  countryCode: '',
  city: '',
  address: '',
  description: '',
  note: '',
  imageUrl: '',
  budget: null,
  plannedDate: null,
  status: 'WANT_TO_GO',
  priority: DEFAULT_WISHLIST_PRIORITY,
  collectionId: null,
};

export function toFormValues(item: WishlistItem): WishlistFormValues {
  return {
    type: item.type,
    name: item.name,
    countryCode: item.countryCode,
    city: item.city ?? '',
    address: item.address ?? '',
    description: item.description ?? '',
    note: item.note ?? '',
    imageUrl: item.imageUrl ?? '',
    budget: item.budget,
    plannedDate: item.plannedDate,
    status: item.status,
    priority: item.priority,
    collectionId: item.collection?.id ?? null,
  };
}
