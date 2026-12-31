import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from './query-keys';

/** 地點與清單會互相影響，也都會影響統計，任何異動都要讓三者一起更新。 */
export function invalidateUserData(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.wishlist.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.collections }),
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
  ]);
}
