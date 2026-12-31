import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ErrorCode, ErrorResponse, WishlistItem } from '@travellist/shared';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { vi } from 'vitest';
import { createQueryClient } from '../app/query-client';
import { routes } from '../app/router';
import { theme } from '../app/theme';

export interface RecordedRequest {
  method: string;
  path: string;
  search: string;
  body: unknown;
}

type Reply = { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>;
type Handler = (request: RecordedRequest) => Reply;

export const testUser = { id: 1, email: 'me@example.com', username: '測試者' };

export const testItem: WishlistItem = {
  id: 7,
  type: 'ATTRACTION',
  name: '清水寺',
  countryCode: 'JP',
  city: '京都',
  address: null,
  description: '世界文化遺產',
  note: '清晨人少',
  imageUrl: null,
  budget: 3000,
  plannedDate: '2027-04-01',
  status: 'WANT_TO_GO',
  priority: 2,
  collection: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

export const pageOf = (items: WishlistItem[]) => ({
  body: { items, meta: { page: 1, limit: 12, total: items.length, totalPages: 1 } },
});

export const errorReply = (
  status: number,
  code: ErrorCode,
  message: string,
  fields?: ErrorResponse['fields'],
) => ({
  status,
  body: { statusCode: status, code, message, fields } satisfies ErrorResponse,
});

export const unauthenticated = errorReply(401, 'UNAUTHENTICATED', '請先登入');

/**
 * 以完整的路由啟動畫面，只取代網路層。key 為「方法 路徑」，例如 'GET /wishlist'。
 */
export function renderApp(path: string, handlers: Record<string, Handler>) {
  const requests: RecordedRequest[] = [];
  const allHandlers: Record<string, Handler> = {
    'GET /auth/me': () => ({ body: testUser }),
    'GET /collections': () => ({ body: { items: [] } }),
    ...handlers,
  };

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost');
    const request: RecordedRequest = {
      method: init.method ?? 'GET',
      path: url.pathname.replace('/api', ''),
      search: url.search,
      body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    };
    requests.push(request);
    const handler = allHandlers[`${request.method} ${request.path}`];
    if (!handler) throw new Error(`測試沒有準備 ${request.method} ${request.path}`);
    const { status = 200, body } = await handler(request);
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  });

  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  render(
    <ThemeProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>,
  );
  return { router, requests, user: userEvent.setup() };
}
