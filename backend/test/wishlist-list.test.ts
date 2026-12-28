import type { WishlistPage } from '@travellist/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './setup/test-app.js';
import { addCollection, addItem, signUp, type Agent } from './setup/test-user.js';

describe('GET /api/wishlist', () => {
  let test: TestApp;
  let me: Agent;

  beforeAll(async () => {
    test = await createTestApp();
  });
  afterAll(() => test.app.close());
  beforeEach(async () => {
    await test.clearData();
    me = await signUp(test, 'me');
  });

  async function search(query: Record<string, string | number> = {}, agent = me) {
    const response = await agent.get('/api/wishlist').query(query).expect(200);
    return response.body as WishlistPage;
  }
  const names = async (query: Record<string, string | number>) =>
    (await search(query)).items.map(({ name }) => name);

  it('沒有資料時回傳空陣列', async () => {
    expect(await search()).toEqual({
      items: [],
      meta: { page: 1, limit: 12, total: 0, totalPages: 0 },
    });
  });

  it('只包含自己的地點，也不能用別人的清單篩選', async () => {
    const collection = await addCollection(me, '日本');
    await addItem(me, { collectionId: collection.id });
    const stranger = await signUp(test, 'stranger');
    await addItem(stranger, { name: '別人的地點' });

    expect((await search()).items.map(({ name }) => name)).toEqual(['清水寺']);
    const leaked = await search({ collectionId: collection.id }, stranger);
    expect(leaked.meta.total).toBe(0);
  });

  it('關鍵字的 OR 條件不會繞過資料隔離', async () => {
    await addItem(me, { note: '祕密筆記' });
    const stranger = await signUp(test, 'stranger');
    expect((await search({ keyword: '祕密' }, stranger)).meta.total).toBe(0);
    expect((await search({ keyword: '祕密' })).meta.total).toBe(1);
  });

  describe('篩選', () => {
    beforeEach(async () => {
      const collection = await addCollection(me, '日本');
      await addItem(me, { name: 'A', status: 'PLANNED', priority: 3, collectionId: collection.id });
      await addItem(me, { name: 'B', status: 'PLANNED', countryCode: 'KR', city: '首爾' });
      await addItem(me, { name: 'C', type: 'RESTAURANT', description: 'Ramen 名店' });
    });

    it('各條件單獨使用', async () => {
      expect(await names({ status: 'PLANNED' })).toEqual(['B', 'A']);
      expect(await names({ type: 'RESTAURANT' })).toEqual(['C']);
      expect(await names({ countryCode: 'KR' })).toEqual(['B']);
      expect(await names({ priority: 3 })).toEqual(['A']);
      expect(await names({ collectionId: 'none' })).toEqual(['C', 'B']);
    });

    it('多個條件必須同時符合', async () => {
      expect(await names({ status: 'PLANNED', countryCode: 'JP' })).toEqual(['A']);
      expect(await names({ status: 'PLANNED', type: 'RESTAURANT' })).toEqual([]);
    });

    it('關鍵字比對名稱、城市與描述，不分大小寫', async () => {
      expect(await names({ keyword: '首爾' })).toEqual(['B']);
      expect(await names({ keyword: 'ramen' })).toEqual(['C']);
      expect(await names({ keyword: '  ' })).toHaveLength(3);
    });
  });

  it('關鍵字中的特殊符號視為一般文字', async () => {
    for (const name of ['100% 果汁', '100 元', 'a_b', 'axb', "it's", 'c\\d']) {
      await addItem(me, { name });
    }
    expect(await names({ keyword: '%' })).toEqual(['100% 果汁']);
    expect(await names({ keyword: 'a_b' })).toEqual(['a_b']);
    expect(await names({ keyword: "'" })).toEqual(["it's"]);
    expect(await names({ keyword: '\\' })).toEqual(['c\\d']);
  });

  describe('排序', () => {
    it('預設由新到舊，可依名稱與優先順序排序', async () => {
      await addItem(me, { name: 'B', priority: 1 });
      await addItem(me, { name: 'A', priority: 3 });
      await addItem(me, { name: 'C', priority: 2 });
      expect(await names({})).toEqual(['C', 'A', 'B']);
      expect(await names({ sortBy: 'name', order: 'ASC' })).toEqual(['A', 'B', 'C']);
      expect(await names({ sortBy: 'priority' })).toEqual(['A', 'C', 'B']);
    });

    it('沒有日期的地點不論升冪或降冪都在最後', async () => {
      await addItem(me, { name: '晚', plannedDate: '2027-12-01' });
      await addItem(me, { name: '未定' });
      await addItem(me, { name: '早', plannedDate: '2027-01-01' });
      expect(await names({ sortBy: 'plannedDate', order: 'ASC' })).toEqual(['早', '晚', '未定']);
      expect(await names({ sortBy: 'plannedDate', order: 'DESC' })).toEqual(['晚', '早', '未定']);
    });
  });

  it('排序值全部相同時，換頁不重複也不遺漏', async () => {
    const created = [];
    for (let index = 0; index < 7; index += 1) created.push((await addItem(me)).id);

    const pages = [];
    for (const page of [1, 2, 3]) pages.push(await search({ page, limit: 3, sortBy: 'name' }));
    expect(pages.map(({ items }) => items.length)).toEqual([3, 3, 1]);
    expect(pages[0]?.meta).toEqual({ page: 1, limit: 3, total: 7, totalPages: 3 });

    const seen = pages.flatMap(({ items }) => items.map(({ id }) => id));
    expect([...seen].sort((a, b) => a - b)).toEqual(created);
    expect((await search({ page: 4, limit: 3 })).items).toEqual([]);
  });

  it.each([
    { sortBy: 'passwordHash' },
    { sortBy: 'name; DROP TABLE users' },
    { order: 'RANDOM' },
    { limit: 51 },
    { page: 0 },
    { status: 'UNKNOWN' },
    { priority: 4 },
    { countryCode: 'XX' },
    { collectionId: 'abc' },
    { userId: 1 },
  ])('拒絕不支援的參數 %o', async (query) => {
    await me.get('/api/wishlist').query(query).expect(400);
  });
});
