import type { Env } from '../../src/config/env.js';
import { loadEnv } from '../../src/config/load-env.js';

const SUFFIX = '_test';

/** 連線設定與開發環境相同，只把資料庫換成測試專用的，避免清掉開發資料。 */
export function loadTestEnv(): Env {
  const env = loadEnv();
  const DB_NAME = env.DB_NAME.endsWith(SUFFIX) ? env.DB_NAME : `${env.DB_NAME}${SUFFIX}`;
  return { ...env, NODE_ENV: 'test', DB_NAME };
}
