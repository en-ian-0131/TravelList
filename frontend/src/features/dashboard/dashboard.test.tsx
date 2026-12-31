import { screen } from '@testing-library/react';
import type { DashboardSummary } from '@travellist/shared';
import { describe, expect, it } from 'vitest';
import { renderApp, testItem } from '../../test/render-app';

const empty: DashboardSummary = {
  total: 0,
  byStatus: { WANT_TO_GO: 0, PLANNED: 0, VISITED: 0 },
  visitedCountryCount: 0,
  recentItems: [],
};

describe('總覽頁', () => {
  it('顯示統計，狀態數字連到篩選後的列表', async () => {
    renderApp('/', {
      'GET /dashboard/summary': () => ({
        body: {
          total: 20,
          byStatus: { WANT_TO_GO: 12, PLANNED: 5, VISITED: 3 },
          visitedCountryCount: 2,
          recentItems: [testItem],
        },
      }),
    });
    expect(await screen.findByRole('link', { name: /12\s*想去/ })).toHaveAttribute(
      'href',
      '/wishlist?status=WANT_TO_GO',
    );
    expect(screen.getByRole('link', { name: /5\s*已規劃/ })).toBeVisible();
    expect(screen.getByRole('link', { name: '清水寺' })).toHaveAttribute('href', '/wishlist/7');
    expect(screen.getByText(/收藏了/)).toHaveTextContent('收藏了 20 個地點，已經去過 2 個國家。');
  });

  it('沒有資料時引導新增第一個地點', async () => {
    renderApp('/dashboard', { 'GET /dashboard/summary': () => ({ body: empty }) });
    expect(await screen.findByRole('link', { name: '新增第一個地點' })).toHaveAttribute(
      'href',
      '/wishlist/new',
    );
  });
});
