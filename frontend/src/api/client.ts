import { errorResponseSchema, type ErrorCode, type FieldError } from '@travellist/shared';
import type { z } from 'zod';

/** NETWORK_ERROR 是前端自己的代碼，代表請求沒有得到可辨識的回應。 */
type ApiErrorCode = ErrorCode | 'NETWORK_ERROR';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fields: FieldError[] = [],
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/** 送出請求並用共用的 schema 檢查回應，確保執行時的資料真的符合型別。 */
export async function request<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options?: RequestOptions,
): Promise<z.output<Schema>> {
  const response = await send(path, options);
  return schema.parse(await response.json());
}

/** 用於沒有回應內容（204）的 API。 */
export async function requestNoContent(path: string, options?: RequestOptions): Promise<void> {
  await send(path, options);
}

async function send(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    // 主動取消（例如離開頁面）不是錯誤，交給 TanStack Query 處理
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', '無法連線，請檢查網路後再試一次');
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const result = errorResponseSchema.safeParse(body);
  if (!result.success) {
    // 例如後端沒有啟動時，由代理伺服器回傳的錯誤頁
    return new ApiError(response.status, 'NETWORK_ERROR', '伺服器沒有回應，請稍後再試');
  }
  const { code, message, fields } = result.data;
  return new ApiError(response.status, code, message, fields);
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '發生錯誤，請稍後再試';
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'NOT_FOUND';
}
