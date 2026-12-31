import { join } from 'node:path';
import { z } from 'zod';

/** src/config 與編譯後的 dist/config 層數相同，往上三層都是專案根目錄。 */
export const ENV_FILE_PATH = join(import.meta.dirname, '../../../.env');

const required = z.string({ error: '缺少必填值' }).min(1, '不可空白');
// 從範本複製但沒填的空白值，視為沒有設定
const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);
const port = z.coerce.number({ error: '必須是數字' }).int().min(1).max(65535);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: port.default(3000),
  /** 後端前面有幾層反向代理。只有代理會覆寫 X-Forwarded-For 時才能設定，否則 IP 可以偽造 */
  TRUST_PROXY_HOPS: z.coerce.number({ error: '必須是數字' }).int().min(0).default(0),
  DB_HOST: required,
  DB_PORT: port.default(3306),
  DB_NAME: required,
  DB_USER: required,
  DB_PASSWORD: required,
  /** MySQL 的 CA 憑證路徑。有設定時使用 TLS 連線，並確認伺服器的憑證 */
  DB_SSL_CA_FILE: optional,
  JWT_SECRET: required.min(32, '至少需要 32 個字元'),
  JWT_EXPIRES_IN_DAYS: z.coerce.number({ error: '必須是數字' }).int().min(1).default(7),
  // 不能用 z.coerce.boolean()：它會把字串 "false" 轉成 true
  REGISTRATION_ENABLED: z
    .enum(['true', 'false'], { error: '只能是 true 或 false' })
    .default('true')
    .transform((value) => value === 'true'),
});

export type Env = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {}

/** 檢查環境變數。錯誤訊息只列出變數名稱與原因，不包含變數的值。 */
export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const details = result.error.issues.map(
    (issue) => `  - ${issue.path.join('.')}：${issue.message}`,
  );
  throw new InvalidEnvError(['環境變數設定有誤，請檢查專案根目錄的 .env：', ...details].join('\n'));
}
