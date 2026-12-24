import { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CollectionEntity } from '../src/collections/collection.entity.js';
import { isDuplicateKeyError } from '../src/common/database-error.js';
import { createDataSourceOptions } from '../src/database/data-source-options.js';
import { UserEntity } from '../src/users/user.entity.js';
import { WishlistItemEntity } from '../src/wishlist/wishlist-item.entity.js';
import { loadTestEnv } from './setup/test-env.js';

describe('資料庫結構', () => {
  let db: DataSource;

  beforeAll(async () => {
    db = await new DataSource(createDataSourceOptions(loadTestEnv())).initialize();
  });
  afterAll(() => db.destroy());
  beforeEach(async () => {
    await db.getRepository(UserEntity).createQueryBuilder().delete().execute();
  });

  const createUser = (email: string) =>
    db.getRepository(UserEntity).save({ email, username: '測試', passwordHash: 'hash' });

  async function createUserWithItem() {
    const user = await createUser('me@example.com');
    const collection = await db
      .getRepository(CollectionEntity)
      .save({ userId: user.id, name: '2027 日本' });
    const item = await db.getRepository(WishlistItemEntity).save({
      userId: user.id,
      collectionId: collection.id,
      type: 'ATTRACTION',
      name: '清水寺',
      countryCode: 'JP',
      city: '京都',
      plannedDate: '2027-04-01',
    });
    return { user, collection, item };
  }

  it('entity 與 migration 建立的資料表沒有差異', async () => {
    const { upQueries } = await db.driver.createSchemaBuilder().log();
    expect(upQueries.map((query) => query.query)).toEqual([]);
  });

  it('email 不可重複', async () => {
    await createUser('me@example.com');
    const error: unknown = await createUser('me@example.com').catch((reason: unknown) => reason);
    expect(isDuplicateKeyError(error)).toBe(true);
  });

  it('刪除清單後，地點保留並變成未分類', async () => {
    const { collection, item } = await createUserWithItem();
    await db.getRepository(CollectionEntity).delete({ id: collection.id });

    const saved = await db.getRepository(WishlistItemEntity).findOneByOrFail({ id: item.id });
    expect(saved.collectionId).toBeNull();
  });

  it('刪除使用者後，清單與地點一併刪除', async () => {
    const { user } = await createUserWithItem();
    await db.getRepository(UserEntity).delete({ id: user.id });

    expect(await db.getRepository(CollectionEntity).count()).toBe(0);
    expect(await db.getRepository(WishlistItemEntity).count()).toBe(0);
  });

  it('套用預設的狀態與優先順序，日期不受時區影響', async () => {
    const { item } = await createUserWithItem();
    const saved = await db.getRepository(WishlistItemEntity).findOneByOrFail({ id: item.id });
    expect(saved).toMatchObject({
      status: 'WANT_TO_GO',
      priority: 2,
      plannedDate: '2027-04-01',
      budget: null,
    });
  });

  it('migration 可以還原後再執行', async () => {
    await db.undoLastMigration();
    expect(await db.query("SHOW TABLES LIKE 'users'")).toEqual([]);
    await db.runMigrations();
    expect(await db.query("SHOW TABLES LIKE 'users'")).toHaveLength(1);
  });
});
