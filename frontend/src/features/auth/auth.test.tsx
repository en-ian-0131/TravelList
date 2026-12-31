import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { errorReply, pageOf, renderApp, testUser, unauthenticated } from '../../test/render-app';

const guest = { 'GET /auth/me': () => unauthenticated };

describe('登入', () => {
  it('未登入時導向登入頁，登入後回到原本的網址', async () => {
    const { router, user } = renderApp('/wishlist?status=PLANNED', {
      ...guest,
      'POST /auth/login': () => ({ body: testUser }),
      'GET /wishlist': () => pageOf([]),
    });

    await user.type(await screen.findByLabelText('Email'), 'me@example.com');
    expect(router.state.location.pathname).toBe('/login');
    await user.type(screen.getByLabelText('密碼'), 'password123');
    await user.click(screen.getByRole('button', { name: '登入' }));

    await screen.findByRole('heading', { name: '願望清單' });
    expect(router.state.location.pathname + router.state.location.search).toBe(
      '/wishlist?status=PLANNED',
    );
  });

  it('帳號或密碼錯誤時顯示訊息，並保留輸入內容', async () => {
    const { user } = renderApp('/login', {
      ...guest,
      'POST /auth/login': () => errorReply(401, 'INVALID_CREDENTIALS', 'Email 或密碼錯誤'),
    });

    await user.type(await screen.findByLabelText('Email'), 'me@example.com');
    await user.type(screen.getByLabelText('密碼'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email 或密碼錯誤');
    expect(screen.getByLabelText('Email')).toHaveValue('me@example.com');
  });

  it('使用途中登入過期時，導向登入頁', async () => {
    const { router } = renderApp('/wishlist', { 'GET /wishlist': () => unauthenticated });
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('已登入時不顯示登入頁', async () => {
    const { router } = renderApp('/login', { 'GET /dashboard/summary': () => ({ status: 500 }) });
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'));
  });
});

describe('登出', () => {
  it('失敗時告知使用者仍在登入狀態', async () => {
    const { user } = renderApp('/wishlist', {
      'GET /wishlist': () => pageOf([]),
      'POST /auth/logout': () => errorReply(500, 'INTERNAL_ERROR', '伺服器發生錯誤'),
    });
    await user.click(await screen.findByRole('button', { name: '登出' }));
    expect(await screen.findByText(/登出失敗，你仍在登入狀態/)).toBeVisible();
  });
});

describe('註冊', () => {
  it('格式錯誤時在欄位旁顯示訊息，不送出請求', async () => {
    const { requests, user } = renderApp('/register', guest);

    await user.type(await screen.findByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('密碼'), 'short');
    await user.click(screen.getByRole('button', { name: '建立帳號' }));

    await waitFor(() => expect(screen.getByLabelText('Email')).toBeInvalid());
    expect(screen.getByLabelText('使用者名稱')).toBeInvalid();
    expect(screen.getByLabelText('密碼')).toBeInvalid();
    expect(requests.filter(({ method }) => method === 'POST')).toEqual([]);
  });

  it('Email 已被註冊時，訊息顯示在 Email 欄位', async () => {
    const message = '這個 Email 已經註冊過';
    const { user } = renderApp('/register', {
      ...guest,
      'POST /auth/register': () =>
        errorReply(409, 'EMAIL_TAKEN', message, [{ field: 'email', message }]),
    });

    await user.type(await screen.findByLabelText('Email'), 'me@example.com');
    await user.type(screen.getByLabelText('使用者名稱'), '測試者');
    await user.type(screen.getByLabelText('密碼'), 'password123');
    await user.click(screen.getByRole('button', { name: '建立帳號' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(message),
    );
  });
});
