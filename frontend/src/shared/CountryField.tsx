import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import type { Ref } from 'react';
import { countryOptions, type CountryOption } from './countries';

const filterOptions = createFilterOptions<CountryOption>({
  stringify: (option) => option.searchText,
});

interface Props {
  /** 國碼；空字串表示沒有選擇 */
  value: string;
  onChange: (code: string) => void;
  onBlur?: () => void;
  label?: string;
  required?: boolean;
  error?: string;
  size?: 'small' | 'medium';
  inputRef?: Ref<HTMLInputElement>;
}

export function CountryField({
  value,
  onChange,
  onBlur,
  label = '國家',
  required,
  error,
  size,
  inputRef,
}: Props) {
  return (
    <Autocomplete
      options={countryOptions}
      value={countryOptions.find(({ code }) => code === value) ?? null}
      onChange={(_event, option) => onChange(option?.code ?? '')}
      onBlur={onBlur}
      getOptionLabel={(option) => option.name}
      getOptionKey={(option) => option.code}
      filterOptions={filterOptions}
      autoHighlight
      size={size}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          error={Boolean(error)}
          helperText={error}
          inputRef={inputRef}
        />
      )}
    />
  );
}
