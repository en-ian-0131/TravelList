import {
  DEFAULT_WISHLIST_PRIORITY,
  wishlistStatuses,
  wishlistTypes,
  type WishlistPriority,
  type WishlistStatus,
  type WishlistType,
} from '@travellist/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { CollectionEntity } from '../collections/collection.entity.js';
import { UserEntity } from '../users/user.entity.js';

@Entity('wishlist_items')
@Index('idx_items_user_created', ['userId', 'createdAt'])
@Index('idx_items_collection', ['collectionId'])
export class WishlistItemEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId: number;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'fk_items_user' })
  user: Relation<UserEntity>;

  @Column({ name: 'collection_id', type: 'int', unsigned: true, nullable: true })
  collectionId: number | null;

  /** 刪除清單時地點保留，變成未分類 */
  @ManyToOne(() => CollectionEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'collection_id', foreignKeyConstraintName: 'fk_items_collection' })
  collection: Relation<CollectionEntity> | null;

  @Column({ type: 'enum', enum: wishlistTypes })
  type: WishlistType;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'country_code', type: 'char', length: 2 })
  countryCode: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 2000, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 2000, nullable: true })
  note: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 2048, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'int', unsigned: true, nullable: true })
  budget: number | null;

  /** YYYY-MM-DD 字串，不轉成 Date，避免時區造成日期偏移 */
  @Column({ name: 'planned_date', type: 'date', nullable: true })
  plannedDate: string | null;

  @Column({ type: 'enum', enum: wishlistStatuses, default: 'WANT_TO_GO' })
  status: WishlistStatus;

  @Column({ type: 'tinyint', unsigned: true, default: DEFAULT_WISHLIST_PRIORITY })
  priority: WishlistPriority;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
