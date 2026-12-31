import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { useState } from 'react';
import { useNotifications } from './notifications';

export function NotificationSnackbar() {
  const current = useNotifications((state) => state.current);
  const [closedId, setClosedId] = useState(0);
  if (!current) return null;

  const close = () => setClosedId(current.id);
  return (
    <Snackbar
      // 每則通知重新計時
      key={current.id}
      open={closedId !== current.id}
      autoHideDuration={4000}
      onClose={(_event, reason) => reason !== 'clickaway' && close()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        severity={current.severity}
        variant="filled"
        onClose={close}
        sx={{ overflowWrap: 'anywhere' }}
      >
        {current.message}
      </Alert>
    </Snackbar>
  );
}
