import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { showServerErrors } from '../../shared/form-errors';
import { useNotifications } from '../../shared/notifications';
import { useCreateItem } from './api';
import { emptyFormValues, formFieldNames } from './form-values';
import { WishlistForm } from './WishlistForm';

export function WishlistCreatePage() {
  const createItem = useCreateItem();
  const navigate = useNavigate();
  const notify = useNotifications((state) => state.notify);

  return (
    <>
      <title>新增地點｜Travel Wishlist</title>
      <Typography variant="h1" sx={{ mb: 4 }}>
        新增地點
      </Typography>
      <WishlistForm
        defaultValues={emptyFormValues}
        submitLabel="新增地點"
        isSubmitting={createItem.isPending}
        cancelTo="/wishlist"
        onSubmit={(input, _changedFields, setError) =>
          createItem.mutate(input, {
            onSuccess: (item) => {
              notify(`已新增「${item.name}」`);
              void navigate(`/wishlist/${item.id}`, { replace: true });
            },
            onError: (error) => showServerErrors(error, setError, formFieldNames),
          })
        }
      />
    </>
  );
}
