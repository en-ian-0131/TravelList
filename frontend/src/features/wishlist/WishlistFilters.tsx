import FilterListIcon from '@mui/icons-material/FilterList';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import {
  UNCATEGORIZED,
  wishlistPriorities,
  wishlistStatuses,
  wishlistTypes,
  type WishlistQuery,
} from '@travellist/shared';
import { useState } from 'react';
import { CountryField } from '../../shared/CountryField';
import { useCollections } from '../collections/api';
import { KeywordField } from './KeywordField';
import { priorityLabels, statusLabels, typeLabels } from '../../shared/labels';
import { countActiveFilters } from './list-params';

const sortOptions = [
  { value: 'createdAt:DESC', label: '最近新增' },
  { value: 'createdAt:ASC', label: '最早新增' },
  { value: 'priority:DESC', label: '優先順序由高到低' },
  { value: 'plannedDate:ASC', label: '日期由近到遠' },
  { value: 'plannedDate:DESC', label: '日期由遠到近' },
  { value: 'name:ASC', label: '名稱' },
];

interface Option {
  value: string | number;
  label: string;
}

interface Props {
  query: WishlistQuery;
  onChange: (changes: Partial<WishlistQuery>) => void;
  onClear: () => void;
}

export function WishlistFilters({ query, onChange, onClear }: Props) {
  const { data: collections = [] } = useCollections();
  const activeCount = countActiveFilters(query);
  // 只影響手機版；桌面版一律展開
  const [isOpen, setIsOpen] = useState(false);
  const sortValue = `${query.sortBy}:${query.order}`;

  return (
    <Box role="search" sx={{ display: 'grid', gap: 2 }}>
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: '1fr 220px' } }}
      >
        <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
          <KeywordField
            value={query.keyword ?? ''}
            onSearch={(keyword) => onChange({ keyword: keyword || undefined })}
          />
        </Box>
        <TextField
          select
          size="small"
          label="排序"
          value={sortOptions.some(({ value }) => value === sortValue) ? sortValue : ''}
          onChange={({ target }) => {
            const [sortBy, order] = target.value.split(':') as [
              WishlistQuery['sortBy'],
              WishlistQuery['order'],
            ];
            onChange({ sortBy, order });
          }}
        >
          {sortOptions.map(({ value, label }) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="outlined"
          startIcon={<FilterListIcon />}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          sx={{ display: { md: 'none' } }}
        >
          篩選{activeCount > 0 && `（${activeCount}）`}
        </Button>
      </Box>

      <Box
        sx={{
          display: { xs: isOpen ? 'grid' : 'none', md: 'grid' },
          gap: 2,
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, minmax(0, 1fr))' },
        }}
      >
        <FilterSelect
          label="狀態"
          value={query.status}
          options={wishlistStatuses.map((value) => ({ value, label: statusLabels[value] }))}
          onChange={(status) => onChange({ status })}
        />
        <FilterSelect
          label="類型"
          value={query.type}
          options={wishlistTypes.map((value) => ({ value, label: typeLabels[value] }))}
          onChange={(type) => onChange({ type })}
        />
        <CountryField
          size="small"
          value={query.countryCode ?? ''}
          onChange={(code) => onChange({ countryCode: code || undefined })}
        />
        <FilterSelect
          label="優先順序"
          value={query.priority}
          options={wishlistPriorities.map((value) => ({ value, label: priorityLabels[value] }))}
          onChange={(priority) => onChange({ priority })}
        />
        <FilterSelect
          label="清單"
          value={query.collectionId}
          options={[
            { value: UNCATEGORIZED, label: '未分類' },
            ...collections.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onChange={(collectionId) => onChange({ collectionId })}
        />
      </Box>

      {activeCount > 0 && (
        <Button onClick={onClear} sx={{ justifySelf: 'start' }}>
          清除篩選
        </Button>
      )}
    </Box>
  );
}

interface FilterSelectProps<T extends string | number> {
  label: string;
  value: T | undefined;
  options: (Option & { value: T })[];
  onChange: (value: T | undefined) => void;
}

function FilterSelect<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: FilterSelectProps<T>) {
  // 清單尚未載入，或網址中的清單已被刪除時，選項裡不會有目前的值
  const isKnown = options.some((option) => option.value === value);
  return (
    <TextField
      select
      size="small"
      label={label}
      value={isKnown ? value : ''}
      onChange={({ target }) => onChange((target.value as T | '') || undefined)}
    >
      <MenuItem value="">全部</MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
