import AddIcon from '@mui/icons-material/Add';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Pagination from '@mui/material/Pagination';
import Typography from '@mui/material/Typography';
import type { WishlistQuery } from '@travellist/shared';
import { Link, Navigate, useSearchParams } from 'react-router';
import { ErrorState } from '../../shared/ErrorState';
import { LoadingState } from '../../shared/LoadingState';
import { StatusMessage } from '../../shared/StatusMessage';
import { useWishlist } from './api';
import { countActiveFilters, parseListParams, toListParams } from './list-params';
import { WishlistCard } from './WishlistCard';
import { WishlistFilters } from './WishlistFilters';

const toListUrl = (query: WishlistQuery) => {
  const search = toListParams(query).toString();
  return search ? `/wishlist?${search}` : '/wishlist';
};

export function WishlistPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = parseListParams(searchParams);

  const changeFilters = (changes: Partial<WishlistQuery>) =>
    setSearchParams(toListParams({ ...query, ...changes, page: 1 }), {
      // 逐字搜尋不留下瀏覽紀錄，否則要按很多次上一頁
      replace: 'keyword' in changes,
    });
  const clearFilters = () => {
    const { sortBy, order, limit } = query;
    setSearchParams(toListParams({ sortBy, order, limit, page: 1 }));
  };

  return (
    <>
      <title>願望清單｜Travel Wishlist</title>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h1">願望清單</Typography>
        <Button component={Link} to="/wishlist/new" variant="contained" startIcon={<AddIcon />}>
          新增地點
        </Button>
      </Box>
      <WishlistFilters query={query} onChange={changeFilters} onClear={clearFilters} />
      <Box sx={{ mt: 3 }}>
        <WishlistResults
          query={query}
          onClear={clearFilters}
          onPageChange={(page) => setSearchParams(toListParams({ ...query, page }))}
        />
      </Box>
    </>
  );
}

interface ResultsProps {
  query: WishlistQuery;
  onClear: () => void;
  onPageChange: (page: number) => void;
}

function WishlistResults({ query, onClear, onPageChange }: ResultsProps) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useWishlist(query);

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const { items, meta } = data;
  if (meta.total === 0) {
    return countActiveFilters(query) > 0 ? (
      <StatusMessage
        title="找不到符合條件的地點"
        description="試著減少篩選條件，或換個關鍵字。"
        action={
          <Button variant="outlined" onClick={onClear}>
            清除篩選
          </Button>
        }
      />
    ) : (
      <StatusMessage
        title="還沒有任何地點"
        description="把第一個想去的地方記下來吧。"
        action={
          <Button component={Link} to="/wishlist/new" variant="contained">
            新增第一個地點
          </Button>
        }
      />
    );
  }
  // 刪除最後一頁僅有的地點後，該頁就不存在了
  if (items.length === 0 && !isPlaceholderData) {
    return <Navigate to={toListUrl({ ...query, page: meta.totalPages })} replace />;
  }

  return (
    <Box aria-busy={isPlaceholderData} sx={{ opacity: isPlaceholderData ? 0.6 : 1 }}>
      <Typography role="status" sx={{ mb: 2, color: 'text.secondary' }}>
        共 {meta.total} 個地點
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gap: 3,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(3, minmax(0, 1fr))',
          },
        }}
      >
        {items.map((item) => (
          <li key={item.id}>
            <WishlistCard item={item} listUrl={toListUrl(query)} />
          </li>
        ))}
      </Box>
      {meta.totalPages > 1 && (
        <Pagination
          count={meta.totalPages}
          page={meta.page}
          onChange={(_event, page) => onPageChange(page)}
          color="primary"
          sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}
        />
      )}
    </Box>
  );
}
