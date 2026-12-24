import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, type TestApp } from './setup/test-app.js';

describe('API 共通行為', () => {
  let test: TestApp;

  beforeAll(async () => {
    test = await createTestApp({ swagger: true });
  });
  afterAll(() => test.app.close());

  it('找不到路徑時回應 404 與統一格式', async () => {
    const response = await test.http.get('/api/unknown').expect(404);
    expect(response.body).toEqual({ statusCode: 404, code: 'NOT_FOUND', message: '找不到資料' });
  });

  it('驗證失敗時列出每個欄位的中文訊息，並拒絕未定義的欄位', async () => {
    const response = await test.http
      .post('/api/auth/register')
      .send({ email: 'not-an-email', username: ' ', password: 'short', userId: 1 })
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: '輸入資料有誤',
      fields: expect.arrayContaining([
        { field: 'email', message: '請輸入有效的 email' },
        { field: 'username', message: '請輸入使用者名稱' },
        { field: 'password', message: '密碼至少 8 個字元' },
        { field: 'userId', message: '不支援的欄位' },
      ]) as unknown,
    });
  });

  it('JSON 格式錯誤時回應 400', async () => {
    const response = await test.http
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);
    expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('不接受 HTML 表單格式', async () => {
    await test.http
      .post('/api/auth/login')
      .type('form')
      .send({ email: 'me@example.com', password: 'correct-horse' })
      .expect(400);
  });

  it('非預期錯誤不把細節回傳給前端', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    vi.spyOn(test.app.get(UsersService), 'findForLogin').mockRejectedValueOnce(
      new Error('internal database detail'),
    );

    const response = await test.http
      .post('/api/auth/login')
      .send({ email: 'me@example.com', password: 'correct-horse' })
      .expect(500);

    expect(response.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: '系統發生錯誤，請稍後再試',
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it('Swagger 由共用的 schema 產生欄位規則', async () => {
    const response = await test.http.get('/api/docs-json').expect(200);
    const document = JSON.stringify(response.body);
    expect(document).toContain('/api/auth/register');
    expect(document).toContain('"maxLength":50');
  });

  it('關閉 Swagger 時沒有文件頁面', async () => {
    const other = await createTestApp({ swagger: false });
    await other.http.get('/api/docs').expect(404);
    await other.http.get('/api/docs-json').expect(404);
    await other.app.close();
  });
});
