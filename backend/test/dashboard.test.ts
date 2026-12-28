import type { DashboardSummary } from '@travellist/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './setup/test-app.js';
import { addCollection, addItem, signUp, type Agent } from './setup/test-user.js';

describe('GET /api/dashboard/summary', () => {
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

  const summary = async (agent: Agent) =>
    (await agent.get('/api/dashboard/summary').expect(200)).body as DashboardSummary;

  it('沒有資料時回傳 0 與空陣列', async () => {
    expect(await summary(me)).toEqual({
      total: 0,
      byStatus: { WANT_TO_GO: 0, PLANNED: 0, VISITED: 0 },
      visitedCountryCount: 0,
      recentItems: [],
    });
  });

  it('未登入時回應 401', async () => {
    await test.http.get('/api/dashboard/summary').expect(401);
  });

  it('只統計自己的資料，同一個國家只算一次', async () => {
    const collection = await addCollection(me, '日本');
    await addItem(me, { name: '1', status: 'VISITED' });
    await addItem(me, { name: '2', status: 'VISITED' });
    await addItem(me, { name: '3', status: 'VISITED', countryCode: 'KR' });
    await addItem(me, { name: '4', status: 'PLANNED', countryCode: 'US' });
    await addItem(me, { name: '5' });
    await addItem(me, { name: '6', collectionId: collection.id });
    const stranger = await signUp(test, 'stranger');
    await addItem(stranger, { name: '別人的', status: 'VISITED', countryCode: 'FR' });

    const result = await summary(me);
    expect(result).toMatchObject({
      total: 6,
      byStatus: { WANT_TO_GO: 2, PLANNED: 1, VISITED: 3 },
      visitedCountryCount: 2,
    });
    expect(result.recentItems.map(({ name }) => name)).toEqual(['6', '5', '4', '3', '2']);
    expect(result.recentItems[0]?.collection).toEqual({ id: collection.id, name: '日本' });
  });
});
