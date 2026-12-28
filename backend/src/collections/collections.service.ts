import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  Collection,
  CollectionList,
  CreateCollectionInput,
  UpdateCollectionInput,
} from '@travellist/shared';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { AppException } from '../common/app-exception.js';
import { isDuplicateKeyError } from '../common/database-error.js';
import { WishlistItemEntity } from '../wishlist/wishlist-item.entity.js';
import { CollectionEntity } from './collection.entity.js';

@Injectable()
export class CollectionsService {
  constructor(
    @InjectRepository(CollectionEntity)
    private readonly collections: Repository<CollectionEntity>,
  ) {}

  async list(userId: number): Promise<CollectionList> {
    const query = this.ownedWithItemCount(userId).orderBy('collection.name', 'ASC');
    return { items: await this.fetch(query) };
  }

  async create(userId: number, input: CreateCollectionInput): Promise<Collection> {
    const { id } = await this.rejectDuplicateName(
      this.collections.save(this.collections.create({ ...input, userId })),
    );
    return this.get(userId, id);
  }

  async update(userId: number, id: number, changes: UpdateCollectionInput): Promise<Collection> {
    if (Object.keys(changes).length > 0) {
      // 條件包含 userId：別人的清單不會符合，所以不會被修改
      await this.rejectDuplicateName(this.collections.update({ id, userId }, changes));
    }
    return this.get(userId, id);
  }

  /** 清單內的地點由資料庫外鍵（ON DELETE SET NULL）自動變成未分類。 */
  async remove(userId: number, id: number): Promise<void> {
    const { affected } = await this.collections.delete({ id, userId });
    if (!affected) throw AppException.notFound();
  }

  /** 把地點放進清單前使用，外鍵只能確認清單存在，無法確認屬於同一人。 */
  isOwnedBy(userId: number, id: number): Promise<boolean> {
    return this.collections.existsBy({ id, userId });
  }

  private async get(userId: number, id: number): Promise<Collection> {
    const query = this.ownedWithItemCount(userId).andWhere('collection.id = :id', { id });
    const [collection] = await this.fetch(query);
    if (!collection) throw AppException.notFound();
    return collection;
  }

  /** 用一次查詢取得清單與地點數量，避免每個清單各查一次（N+1 問題）。 */
  private ownedWithItemCount(userId: number): SelectQueryBuilder<CollectionEntity> {
    return this.collections
      .createQueryBuilder('collection')
      .leftJoin(WishlistItemEntity, 'item', 'item.collectionId = collection.id')
      .addSelect('COUNT(item.id)', 'itemCount')
      .where('collection.userId = :userId', { userId })
      .groupBy('collection.id');
  }

  private async fetch(query: SelectQueryBuilder<CollectionEntity>): Promise<Collection[]> {
    const { entities, raw } = await query.getRawAndEntities<{ itemCount: string }>();
    return entities.map((entity, index) => ({
      id: entity.id,
      name: entity.name,
      description: entity.description,
      itemCount: Number(raw[index]?.itemCount),
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    }));
  }

  private async rejectDuplicateName<T>(write: Promise<T>): Promise<T> {
    try {
      return await write;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      const message = '已經有同名的清單';
      throw new AppException(HttpStatus.CONFLICT, 'COLLECTION_NAME_TAKEN', message, [
        { field: 'name', message },
      ]);
    }
  }
}
