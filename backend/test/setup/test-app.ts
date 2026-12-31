import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { UserEntity } from '../../src/users/user.entity.js';

export interface TestApp {
  app: NestExpressApplication;
  dataSource: DataSource;
  /** 不保存 cookie 的請求 */
  http: ReturnType<typeof request>;
  /** 像瀏覽器一樣保存 cookie，用來模擬一位使用者 */
  createAgent: () => ReturnType<typeof request.agent>;
  /** 刪除所有使用者；清單與地點會由外鍵一併刪除 */
  clearData: () => Promise<void>;
}

interface Options {
  swagger?: boolean;
  trustProxyHops?: number;
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

export async function createTestApp(options: Options = {}): Promise<TestApp> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  const module = await (options.customize?.(builder) ?? builder).compile();
  const app = module.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app, {
    swagger: options.swagger ?? false,
    trustProxyHops: options.trustProxyHops ?? 0,
  });
  await app.init();

  const server = app.getHttpServer();
  const dataSource = app.get(DataSource);
  return {
    app,
    dataSource,
    http: request(server),
    createAgent: () => request.agent(server),
    clearData: async () => {
      await dataSource.getRepository(UserEntity).createQueryBuilder().delete().execute();
    },
  };
}
