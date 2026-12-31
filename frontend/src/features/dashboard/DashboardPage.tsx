import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import {
  dashboardSummarySchema,
  wishlistStatuses,
  type DashboardSummary,
} from '@travellist/shared';
import { Link as RouterLink } from 'react-router';
import { request } from '../../api/client';
import { queryKeys } from '../../api/query-keys';
import { ErrorState } from '../../shared/ErrorState';
import { formatPlace } from '../../shared/format';
import { statusColors, statusLabels, typeLabels } from '../../shared/labels';
import { LoadingState } from '../../shared/LoadingState';
import { StatusMessage } from '../../shared/StatusMessage';

export function DashboardPage() {
  return (
    <>
      <title>總覽｜Travel Wishlist</title>
      <Typography variant="h1">總覽</Typography>
      <DashboardContent />
    </>
  );
}

function DashboardContent() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => request('/dashboard/summary', dashboardSummarySchema, { signal }),
  });

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data.total === 0) {
    return (
      <StatusMessage
        title="還沒有任何地點"
        description="新增想去的地方之後，這裡會顯示你的旅遊進度。"
        action={
          <Button component={RouterLink} to="/wishlist/new" variant="contained">
            新增第一個地點
          </Button>
        }
      />
    );
  }
  return (
    <>
      <Progress summary={data} />
      <RecentItems items={data.recentItems} />
    </>
  );
}

function Progress({ summary }: { summary: DashboardSummary }) {
  const { total, byStatus, visitedCountryCount } = summary;
  return (
    <Box component="section" aria-label="旅遊進度" sx={{ mt: 2 }}>
      <Typography sx={{ fontSize: '1.125rem' }}>
        收藏了 <strong>{total}</strong> 個地點，已經去過 <strong>{visitedCountryCount}</strong>{' '}
        個國家。
      </Typography>
      {/* 各狀態的比例；數字在下方，不需要朗讀 */}
      <Box
        aria-hidden
        sx={{ display: 'flex', gap: '3px', height: 20, my: 3, borderRadius: 1, overflow: 'hidden' }}
      >
        {wishlistStatuses.map(
          (status) =>
            byStatus[status] > 0 && (
              <Box
                key={status}
                sx={{ flexGrow: byStatus[status], bgcolor: statusColors[status] }}
              />
            ),
        )}
      </Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {wishlistStatuses.map((status) => (
          <Link
            key={status}
            component={RouterLink}
            to={`/wishlist?status=${status}`}
            underline="hover"
            sx={{ color: statusColors[status] }}
          >
            <Box
              component="span"
              sx={{ display: 'block', fontSize: '2.5rem', fontWeight: 700, lineHeight: 1.1 }}
            >
              {byStatus[status]}
            </Box>
            {statusLabels[status]}
          </Link>
        ))}
      </Box>
    </Box>
  );
}

function RecentItems({ items }: { items: DashboardSummary['recentItems'] }) {
  return (
    <Box component="section" sx={{ mt: 6 }}>
      <Typography variant="h2">最近新增</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1.5, p: 0 }}>
        {items.map((item) => (
          <Box
            component="li"
            key={item.id}
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 2,
              py: 1.5,
              borderTop: 1,
              borderColor: 'divider',
            }}
          >
            <Box sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
              <Link
                component={RouterLink}
                to={`/wishlist/${item.id}`}
                underline="hover"
                sx={{ fontWeight: 700 }}
              >
                {item.name}
              </Link>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {typeLabels[item.type]}・{formatPlace(item)}
              </Typography>
            </Box>
            <Typography
              variant="body2"
              sx={{ flexShrink: 0, fontWeight: 600, color: statusColors[item.status] }}
            >
              {statusLabels[item.status]}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
