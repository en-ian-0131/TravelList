import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { getErrorMessage } from '../api/client';

interface Props {
  name: string;
  description: string;
  open: boolean;
  isDeleting: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDeleteDialog({
  name,
  description,
  open,
  isDeleting,
  error,
  onConfirm,
  onClose,
}: Props) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="confirm-delete-title">
      <DialogTitle id="confirm-delete-title" sx={{ overflowWrap: 'anywhere' }}>
        刪除「{name}」？
      </DialogTitle>
      <DialogContent>
        <DialogContentText>{description}</DialogContentText>
        {Boolean(error) && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {getErrorMessage(error)}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button autoFocus color="inherit" onClick={onClose}>
          取消
        </Button>
        <Button color="error" variant="contained" loading={isDeleting} onClick={onConfirm}>
          刪除
        </Button>
      </DialogActions>
    </Dialog>
  );
}
