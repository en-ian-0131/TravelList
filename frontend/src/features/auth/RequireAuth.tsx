import { Navigate, Outlet, useLocation } from 'react-router';
import { ErrorState } from '../../shared/ErrorState';
import { LoadingState } from '../../shared/LoadingState';
import { useCurrentUser } from './api';

/**
 * 沒有登入時導向登入頁，並記住原本的位置。
 * 這只是操作體驗，真正的權限檢查在後端。
 */
export function RequireAuth() {
  const { data: user, isPending, isError, error, refetch } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
