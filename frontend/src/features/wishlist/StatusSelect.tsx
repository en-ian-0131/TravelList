import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { wishlistStatuses, type WishlistItem, type WishlistStatus } from '@travellist/shared';
import { useChangeStatus } from './api';
import { statusLabels } from './labels';

const colors: Record<WishlistStatus, string> = {
  WANT_TO_GO: 'primary.main',
  PLANNED: 'warning.main',
  VISITED: 'success.main',
};

export function StatusSelect({ item }: { item: WishlistItem }) {
  const changeStatus = useChangeStatus();
  return (
    <Select
      size="small"
      value={item.status}
      disabled={changeStatus.isPending}
      onChange={({ target }) => changeStatus.mutate({ id: item.id, status: target.value })}
      inputProps={{ 'aria-label': `${item.name}的狀態` }}
      sx={{ color: colors[item.status], fontWeight: 600, minWidth: 112 }}
    >
      {wishlistStatuses.map((status) => (
        <MenuItem key={status} value={status}>
          {statusLabels[status]}
        </MenuItem>
      ))}
    </Select>
  );
}
