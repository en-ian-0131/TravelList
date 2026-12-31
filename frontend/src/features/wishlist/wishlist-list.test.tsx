import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { errorReply, pageOf, renderApp, testItem } from '../../test/render-app';

const changeStatusTo = async (user: ReturnType<typeof renderApp>['user'], label: string) => {
  await user.click(await screen.findByRole('combobox', { name: '清水寺的狀態' }));
  await user.click(await screen.findByRole('option', { name: label }));
};

describe('列表的狀態更新', () => {
  it('回應之前就先更新畫面，且只送出 status', async () => {
    let status = testItem.status;
    let respond = () => {};
    const { requests, user } = renderApp('/wishlist', {
      'GET /wishlist': () => pageOf([{ ...testItem, status }]),
      'PATCH /wishlist/7': () =>
        new Promise((resolve) => {
          respond = () => {
            status = 'VISITED';
            resolve({ body: { ...testItem, status } });
          };
        }),
    });

    await changeStatusTo(user, '已完成');
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: '清水寺的狀態' })).toHaveTextContent('已完成'),
    );
    expect(requests.find(({ method }) => method === 'PATCH')?.body).toEqual({ status: 'VISITED' });

    respond();
    expect(await screen.findByText('「清水寺」已改為已完成')).toBeVisible();
  });

  it('更新失敗時還原狀態並顯示原因', async () => {
    let lists = 0;
    const { user } = renderApp('/wishlist', {
      // 第二次之後不回應，確認狀態是由前端還原，而不是重新取得資料的結果
      'GET /wishlist': () => (lists++ === 0 ? pageOf([testItem]) : new Promise(() => {})),
      'PATCH /wishlist/7': () => errorReply(500, 'INTERNAL_ERROR', '伺服器發生錯誤'),
    });

    await changeStatusTo(user, '已完成');
    expect(await screen.findByText('狀態沒有更新：伺服器發生錯誤')).toBeVisible();
    expect(screen.getByRole('combobox', { name: '清水寺的狀態' })).toHaveTextContent('想去');
  });
});

describe('列表的搜尋與篩選', () => {
  it('停止輸入後才搜尋，並回到第一頁', async () => {
    const { requests, router, user } = renderApp('/wishlist?page=2&type=CITY', {
      'GET /wishlist': () => pageOf([testItem]),
    });

    await user.type(await screen.findByLabelText('搜尋'), '京都');
    await waitFor(() =>
      expect(new URLSearchParams(router.state.location.search).get('keyword')).toBe('京都'),
    );
    const params = new URLSearchParams(router.state.location.search);
    expect(params.get('page')).toBeNull();
    expect(params.get('type')).toBe('CITY');
    await waitFor(() =>
      expect(requests.filter(({ path }) => path === '/wishlist')).toHaveLength(2),
    );
  });

  it('區分「還沒有地點」與「沒有符合條件」', async () => {
    const { user } = renderApp('/wishlist?status=PLANNED', { 'GET /wishlist': () => pageOf([]) });
    expect(await screen.findByText('找不到符合條件的地點')).toBeVisible();
    await user.click(screen.getAllByRole('button', { name: '清除篩選' })[0]!);
    expect(await screen.findByText('還沒有任何地點')).toBeVisible();
  });

  it('載入失敗時可以重試', async () => {
    let attempts = 0;
    const { user } = renderApp('/wishlist', {
      'GET /wishlist': () =>
        attempts++ === 0 ? errorReply(500, 'INTERNAL_ERROR', '伺服器發生錯誤') : pageOf([testItem]),
    });
    await user.click(await screen.findByRole('button', { name: '再試一次' }));
    expect(await screen.findByRole('link', { name: '清水寺' })).toBeVisible();
  });
});
