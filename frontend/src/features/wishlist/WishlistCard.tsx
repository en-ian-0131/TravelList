import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { WishlistItem } from '@travellist/shared';
import { Link as RouterLink } from 'react-router';
import { formatBudget, formatPlace, formatPlannedDate } from '../../shared/format';
import { priorityLabels, typeLabels } from '../../shared/labels';
import { PlacePhoto } from './PlacePhoto';
import { StatusSelect } from './StatusSelect';

interface Props {
  item: WishlistItem;
  /** 目前列表的網址，讓詳情頁能回到相同的篩選結果 */
  listUrl: string;
}

export function WishlistCard({ item, listUrl }: Props) {
  const details = [
    item.plannedDate && formatPlannedDate(item.plannedDate),
    item.budget !== null && formatBudget(item.budget),
  ].filter(Boolean);

  return (
    <Card
      component="article"
      variant="outlined"
      sx={{
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <PlacePhoto imageUrl={item.imageUrl} countryCode={item.countryCode} />
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', flexGrow: 1, gap: 0.5 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {typeLabels[item.type]}・{formatPlace(item)}
        </Typography>
        <Typography variant="h2" sx={{ overflowWrap: 'anywhere' }}>
          <Link
            component={RouterLink}
            to={`/wishlist/${item.id}`}
            state={{ listUrl }}
            underline="hover"
            color="inherit"
            // 把連結的點擊範圍延伸到整張卡片
            sx={{ '&::after': { content: '""', position: 'absolute', inset: 0 } }}
          >
            {item.name}
          </Link>
        </Typography>
        {details.length > 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {details.join('・')}
          </Typography>
        )}
        <Box
          sx={{
            mt: 'auto',
            pt: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* 疊在卡片連結上方，才能單獨操作 */}
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <StatusSelect item={item} />
          </Box>
          <Typography
            variant="body2"
            sx={{
              fontWeight: item.priority === 3 ? 700 : 400,
              color: item.priority === 3 ? 'secondary.main' : 'text.secondary',
            }}
          >
            優先順序：{priorityLabels[item.priority]}
          </Typography>
        </Box>
      </Box>
    </Card>
  );
}
