import { useLocation } from 'react-router';

/** 從列表進入詳情與編輯頁時帶著列表網址，返回時才能保留篩選條件。 */
export function useListUrl(): string {
  const state = useLocation().state as { listUrl?: string } | null;
  return state?.listUrl ?? '/wishlist';
}
