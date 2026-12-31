import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  wishlistItemSchema,
  wishlistPageSchema,
  type CreateWishlistItemInput,
  type UpdateWishlistItemInput,
  type WishlistItem,
  type WishlistPage,
  type WishlistQuery,
  type WishlistStatus,
} from '@travellist/shared';
import { getErrorMessage, request, requestNoContent } from '../../api/client';
import { queryKeys } from '../../api/query-keys';
import { useNotifications } from '../../shared/notifications';
import { statusLabels } from './labels';
import { toListParams } from './list-params';

export function useWishlist(query: WishlistQuery) {
  return useQuery({
    queryKey: queryKeys.wishlist.list(query),
    queryFn: ({ signal }) =>
      request(`/wishlist?${toListParams(query).toString()}`, wishlistPageSchema, { signal }),
    // 換頁或改條件時先保留舊資料，避免畫面閃爍
    placeholderData: keepPreviousData,
  });
}

export function useWishlistItem(id: number) {
  return useQuery({
    queryKey: queryKeys.wishlist.detail(id),
    queryFn: ({ signal }) => request(`/wishlist/${id}`, wishlistItemSchema, { signal }),
  });
}

/** 地點異動會影響列表、清單的地點數量與統計，三者必須一起更新。 */
function invalidateWishlist(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.wishlist.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.collections }),
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
  ]);
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWishlistItemInput) =>
      request('/wishlist', wishlistItemSchema, { method: 'POST', body: input }),
    onSuccess: (item) => {
      queryClient.setQueryData(queryKeys.wishlist.detail(item.id), item);
      void invalidateWishlist(queryClient);
    },
  });
}

export function useUpdateItem(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: UpdateWishlistItemInput) =>
      request(`/wishlist/${id}`, wishlistItemSchema, { method: 'PATCH', body: changes }),
    onSuccess: (item) => {
      queryClient.setQueryData(queryKeys.wishlist.detail(id), item);
      void invalidateWishlist(queryClient);
    },
  });
}

export function useDeleteItem(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestNoContent(`/wishlist/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      // 詳情頁仍在畫面上，只標記過期而不重新取得，否則會對已刪除的地點送出請求
      void queryClient.invalidateQueries({
        queryKey: queryKeys.wishlist.detail(id),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist.lists });
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

interface StatusChange {
  id: number;
  status: WishlistStatus;
}

/** 樂觀更新：先改畫面再送出請求，失敗時還原。 */
export function useChangeStatus() {
  const queryClient = useQueryClient();
  const notify = useNotifications((state) => state.notify);

  return useMutation({
    mutationFn: ({ id, status }: StatusChange) =>
      request(`/wishlist/${id}`, wishlistItemSchema, { method: 'PATCH', body: { status } }),
    onMutate: async ({ id, status }) => {
      // 取消進行中的查詢，避免較晚回來的舊資料蓋掉剛改的狀態
      await queryClient.cancelQueries({ queryKey: queryKeys.wishlist.all });

      const change = (item: WishlistItem) => (item.id === id ? { ...item, status } : item);
      const previousLists = queryClient.getQueriesData<WishlistPage>({
        queryKey: queryKeys.wishlist.lists,
      });
      const previousItem = queryClient.getQueryData<WishlistItem>(queryKeys.wishlist.detail(id));

      queryClient.setQueriesData<WishlistPage>(
        { queryKey: queryKeys.wishlist.lists },
        (page) => page && { ...page, items: page.items.map(change) },
      );
      queryClient.setQueryData<WishlistItem>(
        queryKeys.wishlist.detail(id),
        (item) => item && change(item),
      );
      return { previousLists, previousItem };
    },
    onSuccess: (item) => notify(`「${item.name}」已改為${statusLabels[item.status]}`),
    onError: (error, { id }, context) => {
      context?.previousLists.forEach(([key, page]) => queryClient.setQueryData(key, page));
      if (context?.previousItem) {
        queryClient.setQueryData(queryKeys.wishlist.detail(id), context.previousItem);
      }
      notify(`狀態沒有更新：${getErrorMessage(error)}`, 'error');
    },
    onSettled: () => invalidateWishlist(queryClient),
  });
}
