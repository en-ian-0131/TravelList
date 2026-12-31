import { create } from 'zustand';

interface Notification {
  id: number;
  message: string;
  severity: 'success' | 'error';
}

interface NotificationState {
  current: Notification | null;
  notify: (message: string, severity?: Notification['severity']) => void;
}

/** 操作結果通知。放在全域狀態，因為送出後換頁，新頁面仍要顯示結果。 */
export const useNotifications = create<NotificationState>((set) => ({
  current: null,
  notify: (message, severity = 'success') =>
    set((state) => ({ current: { id: (state.current?.id ?? 0) + 1, message, severity } })),
}));
