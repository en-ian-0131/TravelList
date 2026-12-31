import AddIcon from '@mui/icons-material/Add';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { Collection } from '@travellist/shared';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ErrorState } from '../../shared/ErrorState';
import { LoadingState } from '../../shared/LoadingState';
import { StatusMessage } from '../../shared/StatusMessage';
import { useCollections } from './api';
import { CollectionFormDialog } from './CollectionFormDialog';
import { DeleteCollectionDialog } from './DeleteCollectionDialog';

type OpenDialog =
  { type: 'create' } | { type: 'edit' | 'delete'; collection: Collection } | undefined;

export function CollectionsPage() {
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);

  return (
    <>
      <title>清單分類｜Travel Wishlist</title>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h1">清單分類</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setDialog({ type: 'create' })}
        >
          新增清單
        </Button>
      </Box>
      <CollectionList
        onEdit={(collection) => setDialog({ type: 'edit', collection })}
        onDelete={(collection) => setDialog({ type: 'delete', collection })}
      />
      {dialog?.type === 'create' && <CollectionFormDialog onClose={close} />}
      {dialog?.type === 'edit' && (
        <CollectionFormDialog collection={dialog.collection} onClose={close} />
      )}
      {dialog?.type === 'delete' && (
        <DeleteCollectionDialog collection={dialog.collection} onClose={close} />
      )}
    </>
  );
}

interface ListProps {
  onEdit: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
}

function CollectionList({ onEdit, onDelete }: ListProps) {
  const { data: collections, isPending, isError, error, refetch } = useCollections();

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (collections.length === 0) {
    return (
      <StatusMessage
        title="還沒有任何清單"
        description="用清單把地點依主題分組，例如「2027 日本」。"
      />
    );
  }

  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 3, p: 0 }}>
      {collections.map((collection) => (
        <Box
          component="li"
          key={collection.id}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            py: 2.5,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h2">
              <Link
                component={RouterLink}
                to={`/wishlist?collectionId=${collection.id}`}
                underline="hover"
              >
                {collection.name}
              </Link>
            </Typography>
            <Typography sx={{ color: 'text.secondary' }}>{collection.itemCount} 個地點</Typography>
            {collection.description && (
              <Typography sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>
                {collection.description}
              </Typography>
            )}
          </Box>
          <Button aria-label={`編輯「${collection.name}」`} onClick={() => onEdit(collection)}>
            編輯
          </Button>
          <Button
            color="error"
            aria-label={`刪除「${collection.name}」`}
            onClick={() => onDelete(collection)}
          >
            刪除
          </Button>
        </Box>
      ))}
    </Box>
  );
}
