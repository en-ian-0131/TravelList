import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserEntity } from '../src/users/user.entity.js';
import { createTestApp, type TestApp } from './setup/test-app.js';

const account = { email: 'me@example.com', username: 'Ian', password: 'correct-horse' };
const credentials = { email: account.email, password: account.password };

describe('Auth API', () => {
  let test: TestApp;

  // 每個測試使用新的 app，登入次數才會重新計算
  beforeEach(async () => {
    test = await createTestApp();
    await test.clearData();
    return () => test.app.close();
  });

  const cookieOf = (response: { headers: Record<string, unknown> }) =>
    String((response.headers['set-cookie'] as string[] | undefined)?.[0]);

  describe('註冊', () => {
    it('註冊後成為登入狀態，回應不含密碼', async () => {
      const agent = test.createAgent();
      const response = await agent.post('/api/auth/register').send(account).expect(201);
      expect(response.body).toEqual({
        id: expect.any(Number) as unknown,
        email: account.email,
        username: account.username,
      });

      const me = await agent.get('/api/auth/me').expect(200);
      expect(me.body).toEqual(response.body);
    });

    it('cookie 無法由 JavaScript 讀取，效期 7 天', async () => {
      const response = await test.http.post('/api/auth/register').send(account);
      const cookie = cookieOf(response);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/api');
      expect(cookie).toContain(`Max-Age=${7 * 24 * 60 * 60}`);
      expect(cookie).not.toContain('Secure');
    });

    it('正式環境的 cookie 只透過 HTTPS 傳送', async () => {
      const config = test.app.get(ConfigService);
      const original = config.get.bind(config) as (key: string) => unknown;
      vi.spyOn(config, 'get').mockImplementation((key: string) =>
        key === 'NODE_ENV' ? 'production' : original(key),
      );
      const response = await test.http.post('/api/auth/register').send(account);
      expect(cookieOf(response)).toContain('Secure');
    });

    it('密碼以 argon2id 雜湊儲存', async () => {
      await test.http.post('/api/auth/register').send(account).expect(201);
      const user = await test.dataSource
        .getRepository(UserEntity)
        .findOneOrFail({ where: { email: account.email }, select: { passwordHash: true } });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(user.passwordHash).not.toContain(account.password);
    });

    it('大小寫不同的 email 視為重複', async () => {
      await test.http.post('/api/auth/register').send(account).expect(201);
      const response = await test.http
        .post('/api/auth/register')
        .send({ ...account, email: ' ME@Example.com ' })
        .expect(409);
      expect(response.body).toMatchObject({ code: 'EMAIL_TAKEN', fields: [{ field: 'email' }] });
    });

    it('兩個相同 email 同時註冊，只有一個成功', async () => {
      const responses = await Promise.all([
        test.http.post('/api/auth/register').send(account),
        test.http.post('/api/auth/register').send(account),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    });

    it('密碼長度以位元組計算上限', async () => {
      const register = (password: string) =>
        test.http.post('/api/auth/register').send({ ...account, password });
      await register('密'.repeat(25)).expect(400);
      await register('密'.repeat(24)).expect(201);
    });

    it('關閉註冊時回應 403', async () => {
      const config = test.app.get(ConfigService);
      const original = config.get.bind(config) as (key: string) => unknown;
      vi.spyOn(config, 'get').mockImplementation((key: string) =>
        key === 'REGISTRATION_ENABLED' ? false : original(key),
      );
      const response = await test.http.post('/api/auth/register').send(account).expect(403);
      expect(response.body).toMatchObject({ code: 'REGISTRATION_DISABLED' });
    });
  });

  describe('登入與登出', () => {
    beforeEach(async () => {
      await test.http.post('/api/auth/register').send(account).expect(201);
    });

    it('登入後可以取得自己的資料，登出後不行', async () => {
      const agent = test.createAgent();
      const login = await agent.post('/api/auth/login').send(credentials).expect(200);
      expect(login.body).not.toHaveProperty('passwordHash');
      await agent.get('/api/auth/me').expect(200);

      await agent.post('/api/auth/logout').expect(204);
      const response = await agent.get('/api/auth/me').expect(401);
      expect(response.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    });

    it('帳號不存在與密碼錯誤的回應完全相同', async () => {
      const wrongPassword = await test.http
        .post('/api/auth/login')
        .send({ ...credentials, password: 'wrong-password' })
        .expect(401);
      const unknownEmail = await test.http
        .post('/api/auth/login')
        .send({ ...credentials, email: 'nobody@example.com' })
        .expect(401);
      expect(wrongPassword.body).toMatchObject({ code: 'INVALID_CREDENTIALS' });
      expect(unknownEmail.body).toEqual(wrongPassword.body);
    });

    it('同一帳號每分鐘超過 10 次會被限制，其他帳號不受影響', async () => {
      const attempt = (email: string) =>
        test.http.post('/api/auth/login').send({ email, password: 'wrong-password' });

      for (let count = 0; count < 10; count += 1) await attempt(account.email).expect(401);
      // 改變大小寫不能繞過限制
      const response = await attempt('ME@example.com').expect(429);
      expect(response.body).toMatchObject({ code: 'TOO_MANY_REQUESTS' });
      await attempt('other@example.com').expect(401);
    });
  });

  describe('反向代理後方的 IP', () => {
    const failTimes = async (target: TestApp, count: number, ip: string) => {
      let status = 0;
      for (let index = 0; index < count; index += 1) {
        const response = await target.http
          .post('/api/auth/login')
          .set('X-Forwarded-For', ip)
          .send({ email: account.email, password: 'wrong-password' });
        status = response.status;
      }
      return status;
    };

    it('沒有代理時忽略 X-Forwarded-For，不能靠偽造 IP 繞過限制', async () => {
      await failTimes(test, 10, '203.0.113.1');
      expect(await failTimes(test, 1, '203.0.113.2')).toBe(429);
    });

    it('有代理時依使用者的 IP 分開計算', async () => {
      const proxied = await createTestApp({ trustProxyHops: 1 });
      try {
        expect(await failTimes(proxied, 11, '203.0.113.1')).toBe(429);
        expect(await failTimes(proxied, 1, '203.0.113.2')).toBe(401);
      } finally {
        await proxied.app.close();
      }
    });
  });

  describe('token', () => {
    const me = (token: string) =>
      test.http.get('/api/auth/me').set('Cookie', `access_token=${token}`);

    async function registerAndGetId(): Promise<number> {
      const response = await test.http.post('/api/auth/register').send(account);
      return (response.body as { id: number }).id;
    }

    it('沒有登入時回應 401', async () => {
      await test.http.get('/api/auth/me').expect(401);
    });

    it('拒絕過期的 token', async () => {
      const id = await registerAndGetId();
      const jwt = test.app.get(JwtService, { strict: false });
      await me(await jwt.signAsync({ sub: String(id) })).expect(200);
      await me(await jwt.signAsync({ sub: String(id) }, { expiresIn: '-1s' })).expect(401);
    });

    it('拒絕用其他金鑰簽發或沒有簽章的 token', async () => {
      const id = await registerAndGetId();
      const forged = await new JwtService({ secret: 'x'.repeat(48) }).signAsync({
        sub: String(id),
      });
      const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
      const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: String(id) })}.`;

      await me(forged).expect(401);
      await me(unsigned).expect(401);
    });

    it('帳號刪除後，原本的 token 失效', async () => {
      const agent = test.createAgent();
      await agent.post('/api/auth/register').send(account).expect(201);
      await test.clearData();
      await agent.get('/api/auth/me').expect(401);
    });
  });
});
