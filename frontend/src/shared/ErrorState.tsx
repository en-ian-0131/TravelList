import Button from '@mui/material/Button';
import { getErrorMessage } from '../api/client';
import { StatusMessage } from './StatusMessage';

interface Props {
  error: unknown;
  onRetry: () => void;
}

export function ErrorState({ error, onRetry }: Props) {
  return (
    <StatusMessage
      role="alert"
      title="載入失敗"
      description={getErrorMessage(error)}
      action={
        <Button variant="outlined" onClick={onRetry}>
          再試一次
        </Button>
      }
    />
  );
}
