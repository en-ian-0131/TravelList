import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { queryKeys } from '../api/query-keys';

const MAX_RETRIES = 2;

export function createQueryClient(): QueryClient {
  // 任何 API 回報登入已過期時，把目前使用者設為 null，RequireAuth 就會導向登入頁
  const handleError = (error: Error) => {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
      client.setQueryData(queryKeys.currentUser, null);
    }
  };

  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // 4xx 重試也不會成功，只重試連線問題與伺服器錯誤
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES && !(error instanceof ApiError && isClientError(error)),
      },
    },
  });
  return client;
}

function isClientError({ status }: ApiError): boolean {
  return status >= 400 && status < 500;
}
