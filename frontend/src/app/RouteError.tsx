import Button from '@mui/material/Button';
import { StatusMessage } from '../shared/StatusMessage';

/** 畫面發生未預期的程式錯誤時顯示，取代整頁空白。 */
export function RouteError() {
  return (
    <StatusMessage
      title="畫面發生錯誤"
      description="請重新整理。如果持續發生，請稍後再試。"
      action={
        <Button variant="contained" onClick={() => window.location.reload()}>
          重新整理
        </Button>
      }
    />
  );
}
