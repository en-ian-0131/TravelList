import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userSchema, type LoginInput, type RegisterInput, type User } from '@travellist/shared';
import { ApiError, getErrorMessage, request, requestNoContent } from '../../api/client';
import { queryKeys } from '../../api/query-keys';
import { useNotifications } from '../../shared/notifications';

/** 目前登入的使用者；null 表示沒有登入。 */
export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: async ({ signal }): Promise<User | null> => {
      try {
        return await request('/auth/me', userSchema, { signal });
      } catch (error) {
        // 沒有登入是正常狀態，不是錯誤
        if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return null;
        throw error;
      }
    },
    // 登入狀態只會因為登入、登出或收到 401 而改變，不需要定期重新取得
    staleTime: Infinity,
  });
}

function useStartSession() {
  const queryClient = useQueryClient();
  return (user: User) => {
    // 登入過期後可能換另一個人登入，先清掉前一個人的資料
    queryClient.removeQueries({
      predicate: ({ queryKey }) => queryKey[0] !== queryKeys.currentUser[0],
    });
    queryClient.setQueryData(queryKeys.currentUser, user);
  };
}

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) =>
      request('/auth/login', userSchema, { method: 'POST', body: input }),
    onSuccess: useStartSession(),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      request('/auth/register', userSchema, { method: 'POST', body: input }),
    onSuccess: useStartSession(),
  });
}

export function useLogout() {
  const notify = useNotifications((state) => state.notify);
  return useMutation({
    mutationFn: () => requestNoContent('/auth/logout', { method: 'POST' }),
    // 重新載入整頁，確保記憶體中不留下任何個人資料
    onSuccess: () => window.location.assign('/login'),
    onError: (error) => notify(`登出失敗，你仍在登入狀態：${getErrorMessage(error)}`, 'error'),
  });
}
