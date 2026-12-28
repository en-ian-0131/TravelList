import type { Collection, WishlistItem } from '@travellist/shared';
import type { TestApp } from './test-app.js';

export type Agent = ReturnType<TestApp['createAgent']>;

/** 註冊一位使用者，回傳已登入的 agent。 */
export async function signUp(test: TestApp, name: string): Promise<Agent> {
  const agent = test.createAgent();
  await agent
    .post('/api/auth/register')
    .send({ email: `${name}@example.com`, username: name, password: 'correct-horse' })
    .expect(201);
  return agent;
}

export async function addCollection(agent: Agent, name: string): Promise<Collection> {
  const response = await agent.post('/api/collections').send({ name }).expect(201);
  return response.body as Collection;
}

/** 新增地點，沒有指定的必填欄位使用預設內容。 */
export async function addItem(agent: Agent, input: object = {}): Promise<WishlistItem> {
  const response = await agent
    .post('/api/wishlist')
    .send({ type: 'ATTRACTION', name: '清水寺', countryCode: 'JP', city: '京都', ...input })
    .expect(201);
  return response.body as WishlistItem;
}
