import { z } from 'zod';
import { nullableText } from './common.js';

const fields = {
  name: z.string().trim().min(1, '請輸入清單名稱').max(50, '清單名稱最多 50 個字'),
  description: nullableText('描述', 500),
};

export const createCollectionSchema = z.strictObject({
  name: fields.name,
  description: fields.description.optional(),
});

export const updateCollectionSchema = z.strictObject(fields).partial();

export const collectionSchema = z.object({
  id: z.int(),
  name: z.string(),
  description: z.string().nullable(),
  itemCount: z.int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const collectionListSchema = z.object({ items: z.array(collectionSchema) });

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type CollectionList = z.infer<typeof collectionListSchema>;
