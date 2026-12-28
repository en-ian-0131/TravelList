import { useQuery } from '@tanstack/react-query';
import { collectionListSchema } from '@travellist/shared';
import { request } from '../../api/client';
import { queryKeys } from '../../api/query-keys';

export function useCollections() {
  return useQuery({
    queryKey: queryKeys.collections,
    queryFn: ({ signal }) => request('/collections', collectionListSchema, { signal }),
    select: ({ items }) => items,
  });
}
