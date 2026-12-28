import Typography from '@mui/material/Typography';
import type { UpdateWishlistItemInput, WishlistItem } from '@travellist/shared';
import { useNavigate } from 'react-router';
import { showServerErrors } from '../../shared/form-errors';
import { useNotifications } from '../../shared/notifications';
import { useUpdateItem } from './api';
import { formFieldNames, toFormValues } from './form-values';
import { useListUrl } from './navigation-state';
import { WishlistForm } from './WishlistForm';
import { WishlistItemLoader } from './WishlistItemLoader';

export function WishlistEditPage() {
  return (
    <WishlistItemLoader>{(item) => <EditItem key={item.id} item={item} />}</WishlistItemLoader>
  );
}

function EditItem({ item }: { item: WishlistItem }) {
  const updateItem = useUpdateItem(item.id);
  const navigate = useNavigate();
  const notify = useNotifications((state) => state.notify);
  const listUrl = useListUrl();
  const detailUrl = `/wishlist/${item.id}`;
  const returnToDetail = () => void navigate(detailUrl, { replace: true, state: { listUrl } });

  return (
    <>
      <title>{`編輯${item.name}｜Travel Wishlist`}</title>
      <Typography variant="h1" sx={{ mb: 4, overflowWrap: 'anywhere' }}>
        編輯「{item.name}」
      </Typography>
      <WishlistForm
        defaultValues={toFormValues(item)}
        submitLabel="儲存"
        isSubmitting={updateItem.isPending}
        cancelTo={detailUrl}
        cancelState={{ listUrl }}
        onSubmit={(input, changedFields, setError) => {
          // 只送出改過的欄位，不會蓋掉在其他分頁修改的內容
          const changes = Object.fromEntries(
            formFieldNames.filter((name) => changedFields[name]).map((name) => [name, input[name]]),
          ) as UpdateWishlistItemInput;
          if (Object.keys(changes).length === 0) return returnToDetail();

          updateItem.mutate(changes, {
            onSuccess: () => {
              notify('已儲存變更');
              returnToDetail();
            },
            onError: (error) => showServerErrors(error, setError, formFieldNames),
          });
        }}
      />
    </>
  );
}
