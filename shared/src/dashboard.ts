import { z } from 'zod';
import { wishlistItemSchema, wishlistStatuses } from './wishlist.js';

export const dashboardSummarySchema = z.object({
  total: z.int(),
  byStatus: z.record(z.enum(wishlistStatuses), z.int()),
  visitedCountryCount: z.int(),
  recentItems: z.array(wishlistItemSchema),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
