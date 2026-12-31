import { readFileSync } from 'node:fs';
import type { DataSourceOptions } from 'typeorm';
import { CollectionEntity } from '../collections/collection.entity.js';
import type { Env } from '../config/env.js';
import { UserEntity } from '../users/user.entity.js';
import { WishlistItemEntity } from '../wishlist/wishlist-item.entity.js';
import { migrations } from './migrations/index.js';

type DatabaseEnv = Pick<
  Env,
  'DB_HOST' | 'DB_PORT' | 'DB_NAME' | 'DB_USER' | 'DB_PASSWORD' | 'DB_SSL_CA_FILE'
>;

const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1'];

/** 應用程式、migration 指令與測試共用同一份連線設定。 */
export function createDataSourceOptions(env: DatabaseEnv): DataSourceOptions {
  return {
    type: 'mysql',
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.DB_SSL_CA_FILE ? { ca: readFileSync(env.DB_SSL_CA_FILE) } : undefined,
    // 資料庫一律存 UTC
    timezone: 'Z',
    dateStrings: ['DATE'],
    extra: {
      // MySQL 重新啟動後，第一次以密碼登入需要取得伺服器的公鑰。連線沒有加密時，取得公鑰可能被中間人
      // 攔截，所以只對本機開放；連到其他主機要設定 DB_SSL_CA_FILE，改用 TLS
      allowPublicKeyRetrieval: LOOPBACK_HOSTS.includes(env.DB_HOST),
    },
    entities: [UserEntity, CollectionEntity, WishlistItemEntity],
    migrations,
    synchronize: false,
  };
}
