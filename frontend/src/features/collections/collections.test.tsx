import { screen, waitFor, within } from '@testing-library/react';
import type { Collection } from '@travellist/shared';
import { describe, expect, it } from 'vitest';
import { errorReply, renderApp } from '../../test/render-app';

const japan: Collection = {
  id: 4,
  name: '2027 日本',
  description: null,
  itemCount: 3,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('清單頁', () => {
  it('點選清單會進入該清單的地點', async () => {
    renderApp('/collections', { 'GET /collections': () => ({ body: { items: [japan] } }) });
    expect(await screen.findByRole('link', { name: '2027 日本' })).toHaveAttribute(
      'href',
      '/wishlist?collectionId=4',
    );
    expect(screen.getByText('3 個地點')).toBeVisible();
  });

  it('建立後重新取得清單並關閉視窗', async () => {
    let items: Collection[] = [];
    const { requests, user } = renderApp('/collections', {
      'GET /collections': () => ({ body: { items } }),
      'POST /collections': () => {
        items = [japan];
        return { status: 201, body: japan };
      },
    });
    await screen.findByText('還沒有任何清單');
    await user.click(screen.getByRole('button', { name: '新增清單' }));
    await user.type(await screen.findByLabelText(/名稱/), '2027 日本');
    await user.click(screen.getByRole('button', { name: '建立' }));

    expect(await screen.findByRole('link', { name: '2027 日本' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests.find(({ method }) => method === 'POST')?.body).toEqual({
      name: '2027 日本',
      description: null,
    });
  });

  it('名稱重複時，訊息顯示在名稱欄位，視窗不關閉', async () => {
    const message = '已經有相同名稱的清單';
    const { user } = renderApp('/collections', {
      'GET /collections': () => ({ body: { items: [japan] } }),
      'PATCH /collections/4': () =>
        errorReply(409, 'COLLECTION_NAME_TAKEN', message, [{ field: 'name', message }]),
    });
    await user.click(await screen.findByRole('button', { name: '編輯「2027 日本」' }));
    await user.type(await screen.findByLabelText(/名稱/), '！');
    await user.click(screen.getByRole('button', { name: '儲存' }));
    await waitFor(() => expect(screen.getByLabelText(/名稱/)).toHaveAccessibleDescription(message));
  });

  it('刪除前說明地點會保留', async () => {
    const { requests, user } = renderApp('/collections', {
      'GET /collections': () => ({ body: { items: [japan] } }),
      'DELETE /collections/4': () => ({ status: 204 }),
    });
    await user.click(await screen.findByRole('button', { name: '刪除「2027 日本」' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('清單內的 3 個地點會保留，並變成未分類。');
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(false);

    await user.click(within(dialog).getByRole('button', { name: '刪除' }));
    expect(await screen.findByText('已刪除「2027 日本」')).toBeInTheDocument();
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(true);
  });
});
