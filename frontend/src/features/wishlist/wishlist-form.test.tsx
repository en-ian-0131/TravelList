import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { errorReply, pageOf, renderApp, testItem } from '../../test/render-app';

type User = ReturnType<typeof renderApp>['user'];

const chooseOption = async (user: User, field: string, option: string) => {
  await user.click(await screen.findByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
};

const chooseJapan = async (user: User) => {
  await user.type(screen.getByRole('combobox', { name: /國家/ }), 'japan');
  await user.click(await screen.findByRole('option', { name: '日本' }));
};

describe('新增地點', () => {
  it('景點沒有填城市時顯示錯誤；類型改成國家後不需要城市', async () => {
    const { requests, user } = renderApp('/wishlist/new', {
      'POST /wishlist': () => ({ status: 201, body: { ...testItem, type: 'COUNTRY', city: null } }),
      'GET /wishlist/7': () => ({ body: testItem }),
    });
    await user.type(await screen.findByLabelText(/名稱/), '日本');
    await chooseJapan(user);
    await user.click(screen.getByRole('button', { name: '新增地點' }));
    await waitFor(() => expect(screen.getByLabelText(/城市/)).toBeInvalid());

    await user.type(screen.getByLabelText(/城市/), '京都');
    await chooseOption(user, '類型', '國家');
    expect(screen.queryByLabelText(/城市/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '新增地點' }));

    await waitFor(() =>
      expect(requests.find(({ method }) => method === 'POST')?.body).toMatchObject({
        type: 'COUNTRY',
        name: '日本',
        countryCode: 'JP',
        city: null,
        budget: null,
      }),
    );
  });

  it('後端的欄位錯誤顯示在對應欄位，輸入內容保留', async () => {
    const message = '網址必須以 https:// 開頭';
    const { user } = renderApp('/wishlist/new', {
      'POST /wishlist': () =>
        errorReply(400, 'VALIDATION_FAILED', '輸入的內容有誤', [{ field: 'imageUrl', message }]),
    });
    await user.type(await screen.findByLabelText(/名稱/), '清水寺');
    await chooseJapan(user);
    await user.type(screen.getByLabelText(/城市/), '京都');
    await user.click(screen.getByRole('button', { name: '新增地點' }));

    await waitFor(() =>
      expect(screen.getByLabelText('照片網址')).toHaveAccessibleDescription(message),
    );
    expect(screen.getByLabelText(/名稱/)).toHaveValue('清水寺');
  });
});

describe('編輯地點', () => {
  const handlers = {
    'GET /wishlist/7': () => ({ body: testItem }),
    'PATCH /wishlist/7': () => ({ body: testItem }),
  };

  it('只送出改過的欄位，清空的欄位送出 null', async () => {
    const { requests, router, user } = renderApp('/wishlist/7/edit', handlers);

    await user.clear(await screen.findByLabelText('備註'));
    await user.clear(screen.getByLabelText('預算（新台幣）'));
    await user.click(screen.getByRole('button', { name: '儲存' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/wishlist/7'));
    expect(requests.find(({ method }) => method === 'PATCH')?.body).toEqual({
      note: null,
      budget: null,
    });
  });

  it('沒有修改時不送出請求', async () => {
    const { requests, router, user } = renderApp('/wishlist/7/edit', handlers);
    await user.click(await screen.findByRole('button', { name: '儲存' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/wishlist/7'));
    expect(requests.some(({ method }) => method === 'PATCH')).toBe(false);
  });
});

describe('詳情與刪除', () => {
  it('確認後才刪除，並回到列表', async () => {
    const { requests, router, user } = renderApp('/wishlist/7', {
      'GET /wishlist/7': () => ({ body: testItem }),
      'DELETE /wishlist/7': () => ({ status: 204 }),
      'GET /wishlist': () => pageOf([]),
    });
    await user.click(await screen.findByRole('button', { name: '刪除' }));
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(false);

    await user.click(await screen.findByRole('button', { name: '刪除' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/wishlist'));
    // 刪除後不再查詢已經不存在的地點
    expect(
      requests.filter(({ path, method }) => path === '/wishlist/7' && method === 'GET'),
    ).toHaveLength(1);
  });

  it('地點不存在時顯示找不到頁面', async () => {
    renderApp('/wishlist/99', {
      'GET /wishlist/99': () => errorReply(404, 'NOT_FOUND', '找不到這個地點'),
    });
    expect(await screen.findByText('找不到這個頁面')).toBeVisible();
  });
});
