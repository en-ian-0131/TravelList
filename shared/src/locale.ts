import { config } from 'zod';
import { zhTW } from 'zod/locales';

/** 讓沒有自訂訊息的驗證錯誤顯示繁體中文。前後端各在啟動時呼叫一次。 */
export function useTraditionalChineseMessages(): void {
  config(zhTW());
}
