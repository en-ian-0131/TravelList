import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError, getErrorMessage } from '../api/client';

/**
 * 把後端的欄位錯誤顯示在對應欄位旁；沒有對應欄位的錯誤放在 root.server，由表單上方顯示。
 */
export function showServerErrors<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  fieldNames: readonly Path<Values>[],
): void {
  const fieldErrors = error instanceof ApiError ? error.fields : [];
  const matched = fieldErrors.flatMap(({ field, message }) => {
    const name = fieldNames.find((candidate) => candidate === field);
    return name ? [{ name, message }] : [];
  });

  matched.forEach(({ name, message }, index) =>
    setError(name, { type: 'server', message }, { shouldFocus: index === 0 }),
  );
  if (matched.length === 0) {
    setError('root.server', { type: 'server', message: getErrorMessage(error) });
  }
}
