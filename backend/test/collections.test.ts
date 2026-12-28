import type { Collection, CollectionList } from '@travellist/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './setup/test-app.js';
import { addCollection, addItem, signUp, type Agent } from './setup/test-user.js';

describe('Collections API', () => {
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

  const list = async (agent: Agent) =>
    ((await agent.get('/api/collections').expect(200)).body as CollectionList).items;

  it('建立清單，空白描述視為 null', async () => {
    const response = await me
      .post('/api/collections')
      .send({ name: ' 2027 日本 ', description: '  ' })
      .expect(201);
    expect(response.body).toMatchObject({ name: '2027 日本', description: null, itemCount: 0 });
  });

  it('列表依名稱排序，並顯示各自的地點數量', async () => {
    const b = await addCollection(me, 'B');
    await addCollection(me, 'A');
    await addItem(me, { collectionId: b.id });
    await addItem(me, { collectionId: b.id });
    await addItem(me);

    const items = await list(me);
    expect(items.map(({ name, itemCount }) => [name, itemCount])).toEqual([
      ['A', 0],
      ['B', 2],
    ]);
  });

  it('只修改有傳的欄位，傳 null 可以清空描述', async () => {
    const created = await me
      .post('/api/collections')
      .send({ name: '日本', description: '櫻花季' })
      .expect(201);
    const url = `/api/collections/${(created.body as Collection).id}`;

    const renamed = await me.patch(url).send({ name: '日本行' }).expect(200);
    expect(renamed.body).toMatchObject({ name: '日本行', description: '櫻花季' });
    const cleared = await me.patch(url).send({ description: null }).expect(200);
    expect(cleared.body).toMatchObject({ name: '日本行', description: null });
    await me.patch(url).send({}).expect(200);
    await me.patch(url).send({ name: null }).expect(400);
  });

  it('同一位使用者的清單名稱不可重複，不分大小寫', async () => {
    await addCollection(me, 'Japan');
    const other = await addCollection(me, 'Korea');

    const created = await me.post('/api/collections').send({ name: 'japan' }).expect(409);
    expect(created.body).toMatchObject({
      code: 'COLLECTION_NAME_TAKEN',
      fields: [{ field: 'name' }],
    });
    await me.patch(`/api/collections/${other.id}`).send({ name: 'Japan' }).expect(409);
  });

  it('刪除清單後地點保留並變成未分類', async () => {
    const collection = await addCollection(me, '日本');
    const item = await addItem(me, { collectionId: collection.id });

    await me.delete(`/api/collections/${collection.id}`).expect(204);
    const response = await me.get(`/api/wishlist/${item.id}`).expect(200);
    expect(response.body).toMatchObject({ collection: null });
    await me.delete(`/api/collections/${collection.id}`).expect(404);
  });

  it('未登入時全部回應 401', async () => {
    await test.http.get('/api/collections').expect(401);
    await test.http.post('/api/collections').send({ name: 'A' }).expect(401);
    await test.http.patch('/api/collections/1').send({ name: 'A' }).expect(401);
    await test.http.delete('/api/collections/1').expect(401);
  });

  it('不能讀取、修改或刪除別人的清單，但可以使用相同名稱', async () => {
    const mine = await addCollection(me, '日本');
    const stranger = await signUp(test, 'stranger');
    const url = `/api/collections/${mine.id}`;

    expect(await list(stranger)).toEqual([]);
    await stranger.patch(url).send({ name: '被改掉了' }).expect(404);
    await stranger.patch(url).send({}).expect(404);
    await stranger.delete(url).expect(404);
    await addCollection(stranger, '日本');

    expect(await list(me)).toEqual([mine]);
  });
});
