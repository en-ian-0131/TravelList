import Button from '@mui/material/Button';
import { Link } from 'react-router';
import { StatusMessage } from './StatusMessage';

export function NotFound() {
  return (
    <>
      <title>找不到頁面｜Travel Wishlist</title>
      <StatusMessage
        title="找不到這個頁面"
        description="它可能已經被刪除，或網址有誤。"
        action={
          <Button component={Link} to="/wishlist" variant="contained">
            回到願望清單
          </Button>
        }
      />
    </>
  );
}
