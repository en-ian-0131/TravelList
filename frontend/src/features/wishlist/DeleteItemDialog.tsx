import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { WishlistItem } from '@travellist/shared';
import { getErrorMessage } from '../../api/client';
import { useDeleteItem } from './api';

interface Props {
  item: WishlistItem;
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteItemDialog({ item, open, onClose, onDeleted }: Props) {
  const deleteItem = useDeleteItem(item.id);
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="delete-item-title">
      <DialogTitle id="delete-item-title" sx={{ overflowWrap: 'anywhere' }}>
        刪除「{item.name}」？
      </DialogTitle>
      <DialogContent>
        <DialogContentText>刪除後無法復原。</DialogContentText>
        {deleteItem.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {getErrorMessage(deleteItem.error)}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button autoFocus color="inherit" onClick={onClose}>
          取消
        </Button>
        <Button
          color="error"
          variant="contained"
          loading={deleteItem.isPending}
          onClick={() => deleteItem.mutate(undefined, { onSuccess: onDeleted })}
        >
          刪除
        </Button>
      </DialogActions>
    </Dialog>
  );
}
