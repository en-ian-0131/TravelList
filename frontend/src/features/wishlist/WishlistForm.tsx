import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  createWishlistItemSchema,
  isCityRequired,
  wishlistPriorities,
  wishlistStatuses,
  wishlistTypes,
  type CreateWishlistItemInput,
} from '@travellist/shared';
import { useState, type ReactNode } from 'react';
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type FieldPath,
  type UseFormSetError,
} from 'react-hook-form';
import { Link } from 'react-router';
import { CountryField } from '../../shared/CountryField';
import { useCollections } from '../collections/api';
import type { WishlistFormValues } from './form-values';
import { priorityLabels, statusLabels, typeLabels } from '../../shared/labels';
import { PlacePhoto } from './PlacePhoto';

export type ChangedFields = Partial<Record<keyof WishlistFormValues, unknown>>;

interface Props {
  defaultValues: WishlistFormValues;
  submitLabel: string;
  isSubmitting: boolean;
  cancelTo: string;
  cancelState?: unknown;
  onSubmit: (
    input: CreateWishlistItemInput,
    changedFields: ChangedFields,
    setError: UseFormSetError<WishlistFormValues>,
  ) => void;
}

export function WishlistForm({
  defaultValues,
  submitLabel,
  isSubmitting,
  cancelTo,
  cancelState,
  onSubmit,
}: Props) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<WishlistFormValues, unknown, CreateWishlistItemInput>({
    resolver: zodResolver(createWishlistItemSchema),
    defaultValues,
  });
  const type = useWatch({ control, name: 'type' });

  const submit = handleSubmit((input) => onSubmit(input, dirtyFields, setError));
  const text = (name: 'name' | 'city' | 'address' | 'description' | 'note' | 'imageUrl') => ({
    ...register(name),
    error: Boolean(errors[name]),
    helperText: errors[name]?.message,
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => void submit(event)}
      sx={{ display: 'grid', gap: 5, maxWidth: 760 }}
    >
      {errors.root?.server && <Alert severity="error">{errors.root.server.message}</Alert>}

      <Section title="地點">
        <SelectField
          control={control}
          name="type"
          label="類型"
          options={wishlistTypes.map((value) => ({ value, label: typeLabels[value] }))}
          onChanged={(value) => {
            // 國家沒有城市，隱藏欄位時一併清空，避免送出看不到的內容
            if (value === 'COUNTRY') setValue('city', '', { shouldDirty: true });
          }}
        />
        <TextField label="名稱" required {...text('name')} />
        <Controller
          control={control}
          name="countryCode"
          render={({ field: { ref, ...field }, fieldState }) => (
            <CountryField {...field} inputRef={ref} required error={fieldState.error?.message} />
          )}
        />
        {isCityRequired(type) && <TextField label="城市" required {...text('city')} />}
        <TextField label="地址" {...text('address')} sx={{ gridColumn: '1 / -1' }} />
      </Section>

      <Section title="計畫">
        <SelectField
          control={control}
          name="status"
          label="狀態"
          options={wishlistStatuses.map((value) => ({ value, label: statusLabels[value] }))}
        />
        <SelectField
          control={control}
          name="priority"
          label="優先順序"
          options={wishlistPriorities.map((value) => ({ value, label: priorityLabels[value] }))}
        />
        <Controller
          control={control}
          name="plannedDate"
          render={({ field: { ref, value, onChange, ...field }, fieldState }) => (
            <TextField
              {...field}
              inputRef={ref}
              type="date"
              label="預計日期"
              value={value ?? ''}
              onChange={({ target }) => onChange(target.value || null)}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          )}
        />
        <Controller
          control={control}
          name="budget"
          render={({ field: { ref, value, onChange, ...field }, fieldState }) => (
            <TextField
              {...field}
              inputRef={ref}
              label="預算（新台幣）"
              value={value ?? ''}
              onChange={({ target }) => {
                const digits = target.value.replace(/\D/g, '');
                onChange(digits ? Number(digits) : null);
              }}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
              slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 10 } }}
            />
          )}
        />
        <CollectionField control={control} />
      </Section>

      <Section title="紀錄">
        <TextField
          label="描述"
          multiline
          minRows={3}
          {...text('description')}
          helperText={errors.description?.message ?? '這個地方的介紹'}
          sx={{ gridColumn: '1 / -1' }}
        />
        <TextField
          label="備註"
          multiline
          minRows={3}
          {...text('note')}
          helperText={errors.note?.message ?? '自己的筆記，例如為什麼想去'}
          sx={{ gridColumn: '1 / -1' }}
        />
        <Box sx={{ gridColumn: '1 / -1' }}>
          <TextField
            label="照片網址"
            type="url"
            placeholder="https://"
            {...text('imageUrl')}
            helperText={errors.imageUrl?.message ?? '貼上圖片本身的網址，必須以 https:// 開頭'}
          />
          <PhotoPreview control={control} />
        </Box>
      </Section>

      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
          {submitLabel}
        </Button>
        <Button component={Link} to={cancelTo} state={cancelState} size="large" color="inherit">
          取消
        </Button>
      </Box>
    </Box>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Typography variant="h2" sx={{ mb: 2.5 }}>
        {title}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

interface SelectFieldProps {
  control: Control<WishlistFormValues, unknown, CreateWishlistItemInput>;
  name: FieldPath<WishlistFormValues>;
  label: string;
  options: { value: string | number; label: string }[];
  onChanged?: (value: string | number) => void;
}

function SelectField({ control, name, label, options, onChanged }: SelectFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, onChange, ...field }, fieldState }) => (
        <TextField
          {...field}
          inputRef={ref}
          select
          label={label}
          onChange={({ target }) => {
            onChange(target.value);
            onChanged?.(target.value);
          }}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}

function CollectionField({ control }: Pick<SelectFieldProps, 'control'>) {
  const { data: collections = [] } = useCollections();
  return (
    <Controller
      control={control}
      name="collectionId"
      render={({ field: { ref, value, onChange, ...field }, fieldState }) => (
        <TextField
          {...field}
          inputRef={ref}
          select
          label="清單"
          // 清單載入前選項裡還沒有目前的值
          value={collections.some(({ id }) => id === value) ? value : ''}
          onChange={({ target }) => onChange(target.value === '' ? null : Number(target.value))}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
        >
          <MenuItem value="">未分類</MenuItem>
          {collections.map(({ id, name }) => (
            <MenuItem key={id} value={id}>
              {name}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}

function PhotoPreview({ control }: Pick<SelectFieldProps, 'control'>) {
  const [imageUrl, countryCode] = useWatch({ control, name: ['imageUrl', 'countryCode'] });
  const result = createWishlistItemSchema.shape.imageUrl.safeParse(imageUrl);
  if (!result.success || !result.data) return null;
  return <LoadedPreview key={result.data} imageUrl={result.data} countryCode={countryCode} />;
}

function LoadedPreview({ imageUrl, countryCode }: { imageUrl: string; countryCode: string }) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <Box sx={{ mt: 2, maxWidth: 360 }}>
      <PlacePhoto
        imageUrl={imageUrl}
        countryCode={countryCode}
        onError={() => setHasFailed(true)}
        sx={{ borderRadius: 1 }}
      />
      {hasFailed && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          這個網址無法顯示圖片。仍然可以儲存，但會以預設圖代替。
        </Alert>
      )}
    </Box>
  );
}
