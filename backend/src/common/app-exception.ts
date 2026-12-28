import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorCode, FieldError } from '@travellist/shared';

/** 有明確錯誤代碼、可以安全回傳給前端的錯誤。 */
export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ErrorCode,
    message: string,
    readonly fields?: FieldError[],
  ) {
    super(message, status);
  }

  static validation(fields: FieldError[]): AppException {
    return new AppException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', '輸入資料有誤', fields);
  }

  static unauthenticated(): AppException {
    return new AppException(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', '請先登入');
  }
}
