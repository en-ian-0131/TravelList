import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { WishlistItem } from '@travellist/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ConfirmDeleteDialog } from '../../shared/ConfirmDeleteDialog';
import { useNotifications } from '../../shared/notifications';
import { useDeleteItem } from './api';
import { formatBudget, formatPlace, formatPlannedDate } from '../../shared/format';
import { priorityLabels, typeLabels } from '../../shared/labels';
import { useListUrl } from './navigation-state';
import { PlacePhoto } from './PlacePhoto';
import { StatusSelect } from './StatusSelect';
import { WishlistItemLoader } from './WishlistItemLoader';

export function WishlistDetailPage() {
  return <WishlistItemLoader>{(item) => <ItemDetail item={item} />}</WishlistItemLoader>;
}

function ItemDetail({ item }: { item: WishlistItem }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const deleteItem = useDeleteItem(item.id);
  const navigate = useNavigate();
  const notify = useNotifications((state) => state.notify);
  const listUrl = useListUrl();

  const facts = [
    { label: '優先順序', value: priorityLabels[item.priority] },
    { label: '預計日期', value: item.plannedDate && formatPlannedDate(item.plannedDate) },
    { label: '預算', value: item.budget !== null && formatBudget(item.budget) },
    { label: '清單', value: item.collection?.name ?? '未分類' },
    { label: '地址', value: item.address },
  ];

  return (
    <>
      <title>{`${item.name}｜Travel Wishlist`}</title>
      <Button component={Link} to={listUrl} startIcon={<ArrowBackIcon />} sx={{ mb: 2, ml: -1 }}>
        回到願望清單
      </Button>
      <Box
        component="article"
        sx={{
          display: 'grid',
          gap: { xs: 3, md: 5 },
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 3fr) minmax(0, 2fr)' },
          alignItems: 'start',
        }}
      >
        <PlacePhoto
          imageUrl={item.imageUrl}
          countryCode={item.countryCode}
          sx={{ borderRadius: 1 }}
        />
        <Box>
          <Typography sx={{ color: 'text.secondary' }}>
            {typeLabels[item.type]}・{formatPlace(item)}
          </Typography>
          <Typography variant="h1" sx={{ mt: 0.5, mb: 2, overflowWrap: 'anywhere' }}>
            {item.name}
          </Typography>
          <StatusSelect item={item} />
          <Box
            component="dl"
            sx={{
              my: 3,
              display: 'grid',
              gridTemplateColumns: 'max-content minmax(0, 1fr)',
              columnGap: 3,
              rowGap: 1.25,
              '& dt': { color: 'text.secondary' },
              '& dd': { m: 0, overflowWrap: 'anywhere' },
            }}
          >
            {facts.map(({ label, value }) => (
              <Fact key={label} label={label} value={value} />
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              component={Link}
              to={`/wishlist/${item.id}/edit`}
              state={{ listUrl }}
              variant="contained"
            >
              編輯
            </Button>
            <Button color="error" onClick={() => setIsDialogOpen(true)}>
              刪除
            </Button>
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gap: 3 }}>
          <TextSection title="描述" text={item.description} />
          <TextSection title="備註" text={item.note} />
        </Box>
      </Box>
      <ConfirmDeleteDialog
        name={item.name}
        description="刪除後無法復原。"
        open={isDialogOpen}
        isDeleting={deleteItem.isPending}
        error={deleteItem.error}
        onClose={() => setIsDialogOpen(false)}
        onConfirm={() =>
          deleteItem.mutate(undefined, {
            onSuccess: () => {
              notify(`已刪除「${item.name}」`);
              void navigate(listUrl, { replace: true });
            },
          })
        }
      />
    </>
  );
}

function Fact({ label, value }: { label: string; value: string | false | null }) {
  if (!value) return null;
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

function TextSection({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <section>
      <Typography variant="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {/* pre-line 保留使用者輸入的換行 */}
      <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{text}</Typography>
    </section>
  );
}
