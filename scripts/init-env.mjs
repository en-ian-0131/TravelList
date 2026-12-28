// 由 .env.example 建立 .env，並為機密欄位填入隨機值。已有 .env 時不做任何事。
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const secrets = ['DB_PASSWORD', 'DB_ROOT_PASSWORD', 'JWT_SECRET'];

let content = readFileSync(join(root, '.env.example'), 'utf8');
for (const name of secrets) {
  const emptyEntry = new RegExp(`^${name}=$`, 'm');
  if (!emptyEntry.test(content)) throw new Error(`.env.example 找不到空白的 ${name}`);
  content = content.replace(emptyEntry, `${name}=${randomBytes(48).toString('base64url')}`);
}

try {
  // wx：檔案已存在時失敗，避免覆蓋現有的密碼
  writeFileSync(join(root, '.env'), content, { flag: 'wx', mode: 0o600 });
  console.log('已建立 .env，並填入隨機密碼與金鑰。');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('.env 已存在，沒有做任何變更。');
}
