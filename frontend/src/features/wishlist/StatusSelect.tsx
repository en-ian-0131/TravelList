import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { wishlistStatuses, type WishlistItem } from '@travellist/shared';
import { useChangeStatus } from './api';
import { statusColors, statusLabels } from '../../shared/labels';

export function StatusSelect({ item }: { item: WishlistItem }) {
  const changeStatus = useChangeStatus();
  return (
    <Select
      size="small"
      value={item.status}
      disabled={changeStatus.isPending}
      onChange={({ target }) => changeStatus.mutate({ id: item.id, status: target.value })}
      inputProps={{ 'aria-label': `${item.name}的狀態` }}
      sx={{ color: statusColors[item.status], fontWeight: 600, minWidth: 112 }}
    >
      {wishlistStatuses.map((status) => (
        <MenuItem key={status} value={status}>
          {statusLabels[status]}
        </MenuItem>
      ))}
    </Select>
  );
}
