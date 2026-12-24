import {
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import type { FieldError } from '@travellist/shared';
import { AppException } from './app-exception.js';

type Issue = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0][number];

export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => AppException.validation(issues.flatMap(toFieldErrors)),
  });
}

function toFieldErrors(issue: Issue): FieldError[] {
  const path = (issue.path ?? []).map((part) => String(typeof part === 'object' ? part.key : part));

  // Zod 把所有未定義的欄位放在同一個 issue 的 keys，這裡拆成一個欄位一筆
  if ('keys' in issue && Array.isArray(issue.keys)) {
    return issue.keys.map((key) => ({
      field: [...path, String(key)].join('.'),
      message: '不支援的欄位',
    }));
  }

  return [{ field: path.join('.'), message: issue.message }];
}
