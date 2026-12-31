import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { InvalidEnvError, type Env } from './config/env.js';
import { configureApp } from './configure-app.js';

const logger = new Logger('Bootstrap');

async function bootstrap(): Promise<void> {
  // 動態載入：AppModule 載入時就會檢查環境變數，這樣才能捕捉錯誤並顯示易懂的訊息
  const { AppModule } = await import('./app.module.js');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    bodyParser: false,
  });
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const swagger = config.get('NODE_ENV', { infer: true }) !== 'production';
  const trustProxyHops = config.get('TRUST_PROXY_HOPS', { infer: true });
  configureApp(app, { swagger, trustProxyHops });

  // 收到停止訊號時先關閉資料庫連線
  app.enableShutdownHooks();

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  logger.log(`API：http://localhost:${port}/api`);
  if (swagger) logger.log(`Swagger：http://localhost:${port}/api/docs`);
}

function describeStartupError(error: unknown): string {
  if (error instanceof InvalidEnvError) return error.message;
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null;
  switch (code) {
    case 'ECONNREFUSED':
      return '連不上 MySQL。請確認 Docker 已啟動，並執行 npm run db:up。';
    case 'ER_ACCESS_DENIED_ERROR':
      return 'MySQL 拒絕登入。.env 的 DB_USER 或 DB_PASSWORD 與建立資料庫時不同。';
    case 'EADDRINUSE':
      return 'PORT 已被其他程式使用，請關閉該程式或修改 .env 的 PORT。';
    default:
      return error instanceof Error ? (error.stack ?? error.message) : '未知的啟動錯誤';
  }
}

try {
  await bootstrap();
} catch (error) {
  logger.error(describeStartupError(error));
  process.exit(1);
}
