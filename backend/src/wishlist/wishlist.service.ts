import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CITY_REQUIRED_MESSAGE,
  isCityRequired,
  UNCATEGORIZED,
  type CreateWishlistItemInput,
  type UpdateWishlistItemInput,
  type WishlistItem,
  type WishlistPage,
  type WishlistQuery,
  type WishlistSortField,
  type WishlistType,
} from '@travellist/shared';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { CollectionsService } from '../collections/collections.service.js';
import { AppException } from '../common/app-exception.js';
import { WishlistItemEntity } from './wishlist-item.entity.js';
import { toWishlistItem } from './wishlist-item.mapper.js';

/** 排序欄位的白名單。使用者的輸入只用來查表，不會直接組進 SQL。 */
const SORT_COLUMNS: Record<WishlistSortField, string> = {
  createdAt: 'item.createdAt',
  priority: 'item.priority',
  plannedDate: 'item.plannedDate',
  name: 'item.name',
};

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItemEntity)
    private readonly items: Repository<WishlistItemEntity>,
    private readonly collections: CollectionsService,
  ) {}

  async list(userId: number, query: WishlistQuery): Promise<WishlistPage> {
    const { page, limit } = query;
    const builder = this.items
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.collection', 'collection')
      .where('item.userId = :userId', { userId });
    applyFilters(builder, query);
    applySorting(builder, query);

    const [entities, total] = await builder
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();
    return {
      items: entities.map(toWishlistItem),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async get(userId: number, id: number): Promise<WishlistItem> {
    return toWishlistItem(await this.findOwned(userId, id));
  }

  async create(userId: number, input: CreateWishlistItemInput): Promise<WishlistItem> {
    await this.assertCollectionOwned(userId, input.collectionId);
    const { id } = await this.items.save(
      this.items.create({ ...input, city: resolveCity(input.type, input.city), userId }),
    );
    return this.get(userId, id);
  }

  async update(
    userId: number,
    id: number,
    changes: UpdateWishlistItemInput,
  ): Promise<WishlistItem> {
    const current = await this.findOwned(userId, id);
    await this.assertCollectionOwned(userId, changes.collectionId);

    // 城市規則要看「修改後的完整資料」，所以把現有資料與變更合併後再判斷
    const next = { ...current, ...changes };
    await this.items.update(
      { id, userId },
      { ...changes, city: resolveCity(next.type, next.city) },
    );
    return this.get(userId, id);
  }

  async remove(userId: number, id: number): Promise<void> {
    const { affected } = await this.items.delete({ id, userId });
    if (!affected) throw AppException.notFound();
  }

  private async findOwned(userId: number, id: number): Promise<WishlistItemEntity> {
    // 擁有者是查詢條件的一部分，別人的資料與不存在的資料結果相同
    const item = await this.items.findOne({
      where: { id, userId },
      relations: { collection: true },
    });
    if (!item) throw AppException.notFound();
    return item;
  }

  private async assertCollectionOwned(
    userId: number,
    collectionId: number | null | undefined,
  ): Promise<void> {
    if (collectionId === null || collectionId === undefined) return;
    if (await this.collections.isOwnedBy(userId, collectionId)) return;
    throw AppException.validation([{ field: 'collectionId', message: '找不到這個清單' }]);
  }
}

function resolveCity(type: WishlistType, city: string | null | undefined): string | null {
  if (!isCityRequired(type)) return null;
  if (!city) throw AppException.validation([{ field: 'city', message: CITY_REQUIRED_MESSAGE }]);
  return city;
}

function applyFilters(builder: SelectQueryBuilder<WishlistItemEntity>, query: WishlistQuery): void {
  const { keyword, status, type, countryCode, priority, collectionId } = query;

  if (status) builder.andWhere('item.status = :status', { status });
  if (type) builder.andWhere('item.type = :type', { type });
  if (countryCode) builder.andWhere('item.countryCode = :countryCode', { countryCode });
  if (priority) builder.andWhere('item.priority = :priority', { priority });

  if (collectionId === UNCATEGORIZED) builder.andWhere('item.collectionId IS NULL');
  else if (collectionId) builder.andWhere('item.collectionId = :collectionId', { collectionId });

  if (keyword) {
    const columns = ['item.name', 'item.city', 'item.description', 'item.note'];
    const condition = columns.map((column) => `${column} LIKE :keyword`).join(' OR ');
    builder.andWhere(`(${condition})`, { keyword: `%${escapeLikePattern(keyword)}%` });
  }
}

/** LIKE 中 % 代表任意文字、_ 代表任意一個字，跳脫後才會當成一般文字搜尋。 */
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function applySorting(
  builder: SelectQueryBuilder<WishlistItemEntity>,
  { sortBy, order }: WishlistQuery,
): void {
  // MySQL 把 NULL 視為最小值，升冪時會排在最前面。先依「是否沒有日期」排序，讓它們固定在最後
  if (sortBy === 'plannedDate') builder.addOrderBy('item.plannedDate IS NULL', 'ASC');
  builder.addOrderBy(SORT_COLUMNS[sortBy], order);
  // 主要排序相同時順序不固定，換頁可能重複或遺漏，所以最後以唯一的 id 決定
  builder.addOrderBy('item.id', order);
}
