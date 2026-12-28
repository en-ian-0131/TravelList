import { Module, StandardSchemaSerializerInterceptor } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ErrorResponseFilter } from './error-response.filter.js';
import { createValidationPipe } from './validation.pipe.js';

/** 套用到所有 API 的輸入驗證、回應過濾與錯誤格式。 */
@Module({
  providers: [
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
    { provide: APP_FILTER, useClass: ErrorResponseFilter },
  ],
})
export class CommonModule {}
