import { z } from 'zod';

export const errorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'REGISTRATION_DISABLED',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'COLLECTION_NAME_TAKEN',
  'TOO_MANY_REQUESTS',
  'INTERNAL_ERROR',
] as const;

export const fieldErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

export const errorResponseSchema = z.object({
  statusCode: z.int(),
  code: z.enum(errorCodes),
  message: z.string(),
  fields: z.array(fieldErrorSchema).optional(),
});

export type ErrorCode = (typeof errorCodes)[number];
export type FieldError = z.infer<typeof fieldErrorSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
