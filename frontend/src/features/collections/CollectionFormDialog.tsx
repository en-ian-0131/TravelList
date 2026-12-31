import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import {
  createCollectionSchema,
  type Collection,
  type CreateCollectionInput,
} from '@travellist/shared';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { showServerErrors } from '../../shared/form-errors';
import { useNotifications } from '../../shared/notifications';
import { useSaveCollection } from './api';

interface Props {
  /** 沒有傳入時為新增 */
  collection?: Collection;
  onClose: () => void;
}

export function CollectionFormDialog({ collection, onClose }: Props) {
  const save = useSaveCollection(collection?.id);
  const notify = useNotifications((state) => state.notify);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<z.input<typeof createCollectionSchema>, unknown, CreateCollectionInput>({
    resolver: zodResolver(createCollectionSchema),
    defaultValues: {
      name: collection?.name ?? '',
      description: collection?.description ?? '',
    },
  });

  const onSubmit = handleSubmit((input) =>
    save.mutate(input, {
      onSuccess: ({ name }) => {
        notify(collection ? '已儲存變更' : `已建立「${name}」`);
        onClose();
      },
      onError: (error) => showServerErrors(error, setError, ['name', 'description']),
    }),
  );

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="collection-form-title">
      <Box
        component="form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        // 不產生額外的方塊，保留 Dialog 內容過長時的捲動
        sx={{ display: 'contents' }}
      >
        <DialogTitle id="collection-form-title">{collection ? '編輯清單' : '新增清單'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {errors.root?.server && <Alert severity="error">{errors.root.server.message}</Alert>}
            <TextField
              autoFocus
              label="名稱"
              required
              error={Boolean(errors.name)}
              helperText={errors.name?.message ?? '例如：2027 日本'}
              {...register('name')}
            />
            <TextField
              label="描述"
              multiline
              minRows={3}
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
              {...register('description')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" variant="contained" loading={save.isPending}>
            {collection ? '儲存' : '建立'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
