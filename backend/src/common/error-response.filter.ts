import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { ErrorResponse } from '@travellist/shared';
import type { Response } from 'express';
import { AppException } from './app-exception.js';

/** 把所有錯誤轉成 docs/05-api-specification.md 定義的格式。 */
@Catch()
export class ErrorResponseFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorResponseFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    host.switchToHttp().getResponse<Response>().status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorResponse {
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        ...(exception.fields && { fields: exception.fields }),
      };
    }

    const status = getStatus(exception);
    if (status === 404) {
      return { statusCode: 404, code: 'NOT_FOUND', message: '找不到資料' };
    }
    if (status === 429) {
      return { statusCode: 429, code: 'TOO_MANY_REQUESTS', message: '嘗試次數過多，請稍後再試' };
    }
    if (status !== undefined && status >= 400 && status < 500) {
      // 例如 JSON 格式錯誤、內容過大
      return { statusCode: 400, code: 'VALIDATION_FAILED', message: '請求格式有誤' };
    }

    this.logUnexpected(exception);
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: '系統發生錯誤，請稍後再試',
    };
  }

  /**
   * 只記錄訊息與 stack，不記錄整個錯誤物件：
   * TypeORM 的 QueryFailedError 帶有 SQL 參數，可能包含密碼雜湊或個人資料。
   */
  private logUnexpected(exception: unknown): void {
    if (exception instanceof Error) this.logger.error(exception.message, exception.stack);
    else this.logger.error('拋出的值不是 Error');
  }
}

/** HttpException 用 getStatus()；Express 中介軟體（例如 JSON 解析）的錯誤用 status 屬性。 */
function getStatus(exception: unknown): number | undefined {
  if (exception instanceof HttpException) return exception.getStatus();
  if (typeof exception === 'object' && exception !== null && 'status' in exception) {
    return typeof exception.status === 'number' ? exception.status : undefined;
  }
  return undefined;
}
