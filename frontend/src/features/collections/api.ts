import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  collectionListSchema,
  collectionSchema,
  type CreateCollectionInput,
} from '@travellist/shared';
import { request, requestNoContent } from '../../api/client';
import { invalidateUserData } from '../../api/invalidate';
import { queryKeys } from '../../api/query-keys';

export function useCollections() {
  return useQuery({
    queryKey: queryKeys.collections,
    queryFn: ({ signal }) => request('/collections', collectionListSchema, { signal }),
    select: ({ items }) => items,
  });
}

/** 沒有傳 id 時新增，有 id 時修改。 */
export function useSaveCollection(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCollectionInput) =>
      id === undefined
        ? request('/collections', collectionSchema, { method: 'POST', body: input })
        : request(`/collections/${id}`, collectionSchema, { method: 'PATCH', body: input }),
    onSuccess: () => invalidateUserData(queryClient),
  });
}

export function useDeleteCollection(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestNoContent(`/collections/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateUserData(queryClient),
  });
}
