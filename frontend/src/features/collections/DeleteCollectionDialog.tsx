import type { Collection } from '@travellist/shared';
import { ConfirmDeleteDialog } from '../../shared/ConfirmDeleteDialog';
import { useNotifications } from '../../shared/notifications';
import { useDeleteCollection } from './api';

interface Props {
  collection: Collection;
  onClose: () => void;
}

export function DeleteCollectionDialog({ collection, onClose }: Props) {
  const { id, name, itemCount } = collection;
  const deleteCollection = useDeleteCollection(id);
  const notify = useNotifications((state) => state.notify);

  return (
    <ConfirmDeleteDialog
      name={name}
      description={
        itemCount > 0
          ? `清單內的 ${itemCount} 個地點會保留，並變成未分類。`
          : '這個清單沒有地點，刪除後無法復原。'
      }
      open
      isDeleting={deleteCollection.isPending}
      error={deleteCollection.error}
      onClose={onClose}
      onConfirm={() =>
        deleteCollection.mutate(undefined, {
          onSuccess: () => {
            notify(`已刪除「${name}」`);
            onClose();
          },
        })
      }
    />
  );
}
