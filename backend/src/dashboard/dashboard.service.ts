import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { DashboardSummary, WishlistStatus } from '@travellist/shared';
import { Repository } from 'typeorm';
import { WishlistItemEntity } from '../wishlist/wishlist-item.entity.js';
import { toWishlistItem } from '../wishlist/wishlist-item.mapper.js';

const RECENT_ITEM_COUNT = 5;

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(WishlistItemEntity)
    private readonly items: Repository<WishlistItemEntity>,
  ) {}

  async getSummary(userId: number): Promise<DashboardSummary> {
    // 三個查詢互不依賴，同時執行
    const [byStatus, visitedCountryCount, recentItems] = await Promise.all([
      this.countByStatus(userId),
      this.countVisitedCountries(userId),
      this.items.find({
        where: { userId },
        relations: { collection: true },
        order: { createdAt: 'DESC', id: 'DESC' },
        take: RECENT_ITEM_COUNT,
      }),
    ]);

    return {
      total: byStatus.WANT_TO_GO + byStatus.PLANNED + byStatus.VISITED,
      byStatus,
      visitedCountryCount,
      recentItems: recentItems.map(toWishlistItem),
    };
  }

  private async countByStatus(userId: number): Promise<Record<WishlistStatus, number>> {
    const rows = await this.items
      .createQueryBuilder('item')
      .select('item.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('item.userId = :userId', { userId })
      .groupBy('item.status')
      .getRawMany<{ status: WishlistStatus; count: string }>();

    // GROUP BY 不會回傳數量為 0 的狀態，所以從 0 開始填
    const counts: Record<WishlistStatus, number> = { WANT_TO_GO: 0, PLANNED: 0, VISITED: 0 };
    for (const { status, count } of rows) counts[status] = Number(count);
    return counts;
  }

  private async countVisitedCountries(userId: number): Promise<number> {
    const row = await this.items
      .createQueryBuilder('item')
      .select('COUNT(DISTINCT item.countryCode)', 'count')
      .where('item.userId = :userId AND item.status = :status', { userId, status: 'VISITED' })
      .getRawOne<{ count: string }>();
    return Number(row?.count ?? 0);
  }
}
