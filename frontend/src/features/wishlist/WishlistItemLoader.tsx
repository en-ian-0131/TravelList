import { idParamSchema, type WishlistItem } from '@travellist/shared';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { isNotFound } from '../../api/client';
import { ErrorState } from '../../shared/ErrorState';
import { LoadingState } from '../../shared/LoadingState';
import { NotFound } from '../../shared/NotFound';
import { useWishlistItem } from './api';

interface Props {
  children: (item: WishlistItem) => ReactNode;
}

/** 依網址的 id 載入地點，詳情頁與編輯頁共用載入中、找不到與失敗的處理。 */
export function WishlistItemLoader({ children }: Props) {
  const id = idParamSchema.safeParse(useParams().id);
  if (!id.success) return <NotFound />;
  return <LoadedItem id={id.data}>{children}</LoadedItem>;
}

function LoadedItem({ id, children }: Props & { id: number }) {
  const { data, isPending, isError, error, refetch } = useWishlistItem(id);
  if (isPending) return <LoadingState />;
  if (isError) {
    if (isNotFound(error)) return <NotFound />;
    return <ErrorState error={error} onRetry={() => void refetch()} />;
  }
  return children(data);
}
