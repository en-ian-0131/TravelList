import type { WishlistItem } from '@travellist/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './setup/test-app.js';
import { addCollection, addItem, signUp, type Agent } from './setup/test-user.js';

const required = { type: 'ATTRACTION', name: '清水寺', countryCode: 'JP', city: '京都' };
const optional = {
  address: '京都市東山區',
  description: '世界遺產',
  note: '櫻花季去',
  imageUrl: 'https://example.com/kiyomizu.jpg',
  budget: 30000,
  plannedDate: '2027-04-01',
};

describe('Wishlist API', () => {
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

  const patch = (id: number, changes: object) => me.patch(`/api/wishlist/${id}`).send(changes);
  const get = async (id: number) =>
    (await me.get(`/api/wishlist/${id}`).expect(200)).body as WishlistItem;

  describe('新增', () => {
    it('只填必填欄位即可新增，其他使用預設值', async () => {
      const response = await me.post('/api/wishlist').send(required).expect(201);
      expect(response.body).toEqual({
        ...required,
        id: expect.any(Number) as unknown,
        address: null,
        description: null,
        note: null,
        imageUrl: null,
        budget: null,
        plannedDate: null,
        status: 'WANT_TO_GO',
        priority: 2,
        collection: null,
        createdAt: expect.any(String) as unknown,
        updatedAt: expect.any(String) as unknown,
      });
    });

    it('儲存所有欄位', async () => {
      const collection = await addCollection(me, '日本');
      const item = await addItem(me, {
        ...optional,
        status: 'PLANNED',
        priority: 3,
        collectionId: collection.id,
      });
      expect(await get(item.id)).toMatchObject({
        ...required,
        ...optional,
        status: 'PLANNED',
        priority: 3,
        collection: { id: collection.id, name: '日本' },
      });
    });

    it('一次回報所有欄位錯誤，包含城市', async () => {
      const response = await me
        .post('/api/wishlist')
        .send({ type: 'CITY', name: '', countryCode: 'XX', budget: -1 })
        .expect(400);
      const { fields } = response.body as { fields: { field: string }[] };
      expect(fields.map(({ field }) => field).sort()).toEqual([
        'budget',
        'city',
        'countryCode',
        'name',
      ]);
    });

    it('不接受由前端指定擁有者', async () => {
      await me
        .post('/api/wishlist')
        .send({ ...required, userId: 1 })
        .expect(400);
    });
  });

  describe('修改', () => {
    it('只改狀態時，其他欄位（包含優先順序）維持不變', async () => {
      const item = await addItem(me, { ...optional, priority: 3 });
      const response = await patch(item.id, { status: 'VISITED' }).expect(200);
      expect(response.body).toEqual({
        ...item,
        status: 'VISITED',
        updatedAt: expect.any(String) as unknown,
      });
    });

    it('選填欄位可以清空，必填欄位不行', async () => {
      const item = await addItem(me, optional);
      const cleared = Object.fromEntries(Object.keys(optional).map((key) => [key, null]));
      const response = await patch(item.id, cleared).expect(200);
      expect(response.body).toMatchObject(cleared);
      await patch(item.id, { name: null }).expect(400);
      await patch(item.id, { status: null }).expect(400);
    });

    it('改為國家時清除城市，改回其他類型時必須提供城市', async () => {
      const item = await addItem(me);
      const country = await patch(item.id, { type: 'COUNTRY', city: '會被忽略' }).expect(200);
      expect(country.body).toMatchObject({ type: 'COUNTRY', city: null });

      const failed = await patch(item.id, { type: 'CITY' }).expect(400);
      expect(failed.body).toMatchObject({ fields: [{ field: 'city', message: '請輸入城市' }] });
      expect(await get(item.id)).toMatchObject({ type: 'COUNTRY' });

      await patch(item.id, { type: 'CITY', city: '大阪' }).expect(200);
      await patch(item.id, { city: '' }).expect(400);
    });

    it('可以放進清單，也可以移出', async () => {
      const collection = await addCollection(me, '日本');
      const item = await addItem(me);
      const added = await patch(item.id, { collectionId: collection.id }).expect(200);
      expect(added.body).toMatchObject({ collection: { id: collection.id } });
      const removed = await patch(item.id, { collectionId: null }).expect(200);
      expect(removed.body).toMatchObject({ collection: null });
    });
  });

  it('刪除後不再能取得', async () => {
    const item = await addItem(me);
    await me.delete(`/api/wishlist/${item.id}`).expect(204);
    await me.get(`/api/wishlist/${item.id}`).expect(404);
    await me.delete(`/api/wishlist/${item.id}`).expect(404);
  });

  it('id 格式錯誤時回應 400', async () => {
    await me.get('/api/wishlist/abc').expect(400);
    await me.get('/api/wishlist/0').expect(400);
  });

  describe('資料隔離', () => {
    it('未登入時全部回應 401', async () => {
      await test.http.get('/api/wishlist').expect(401);
      await test.http.get('/api/wishlist/1').expect(401);
      await test.http.post('/api/wishlist').send(required).expect(401);
      await test.http.patch('/api/wishlist/1').send({ name: 'A' }).expect(401);
      await test.http.delete('/api/wishlist/1').expect(401);
    });

    it('不能讀取、修改或刪除別人的地點，回應與不存在時相同', async () => {
      const mine = await addItem(me);
      const stranger = await signUp(test, 'stranger');
      const url = `/api/wishlist/${mine.id}`;

      const others = await stranger.get(url).expect(404);
      const missing = await stranger.get('/api/wishlist/4294967295').expect(404);
      expect(others.body).toEqual(missing.body);
      await stranger.patch(url).send({ name: '被改掉了' }).expect(404);
      await stranger.delete(url).expect(404);

      expect(await get(mine.id)).toEqual(mine);
    });

    it('不能把地點放進別人的清單，回應與清單不存在時相同', async () => {
      const stranger = await signUp(test, 'stranger');
      const theirs = await addCollection(stranger, '別人的清單');
      const item = await addItem(me);

      const others = await patch(item.id, { collectionId: theirs.id }).expect(400);
      const missing = await patch(item.id, { collectionId: 4294967295 }).expect(400);
      expect(others.body).toMatchObject({ fields: [{ field: 'collectionId' }] });
      expect(others.body).toEqual(missing.body);
      await me
        .post('/api/wishlist')
        .send({ ...required, collectionId: theirs.id })
        .expect(400);
      expect(await get(item.id)).toMatchObject({ collection: null });
    });
  });
});
