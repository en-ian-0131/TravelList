import { userSchema } from '@travellist/shared';
import { describe, expect, it, vi } from 'vitest';
import { request } from './client';

const stubResponse = (body: string, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));

describe('request', () => {
  it('回傳通過 schema 檢查的資料', async () => {
    const user = { id: 1, email: 'a@example.com', username: 'A' };
    stubResponse(JSON.stringify(user));
    await expect(request('/auth/me', userSchema)).resolves.toEqual(user);
  });

  it('回應不符合 schema 時拋出錯誤，不讓錯誤的資料進入畫面', async () => {
    stubResponse(JSON.stringify({ id: '1' }));
    await expect(request('/auth/me', userSchema)).rejects.toThrow();
  });

  it('保留後端的錯誤代碼、訊息與欄位', async () => {
    const fields = [{ field: 'email', message: 'Email 已被註冊' }];
    stubResponse(
      JSON.stringify({ statusCode: 409, code: 'EMAIL_TAKEN', message: 'Email 已被註冊', fields }),
      409,
    );
    await expect(request('/auth/register', userSchema)).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_TAKEN',
      fields,
    });
  });

  it('伺服器回傳非 JSON 的錯誤頁時，提供可理解的訊息', async () => {
    stubResponse('<html>Bad Gateway</html>', 502);
    await expect(request('/auth/me', userSchema)).rejects.toMatchObject({
      status: 502,
      code: 'NETWORK_ERROR',
      message: '伺服器沒有回應，請稍後再試',
    });
  });

  it('連不上伺服器時，轉成 NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(request('/auth/me', userSchema)).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });
});
