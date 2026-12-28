import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { ENV_FILE_PATH, parseEnv, type Env } from './env.js';

/** 供 NestJS 以外的程式（migration 指令、測試）讀取設定。已存在的環境變數優先於 .env。 */
export function loadEnv(): Env {
  if (existsSync(ENV_FILE_PATH)) loadEnvFile(ENV_FILE_PATH);
  return parseEnv(process.env);
}
