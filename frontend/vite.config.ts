import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // 瀏覽器只看到一個來源，登入 cookie 才能正常使用，也不需要設定 CORS
    proxy: { '/api': `http://127.0.0.1:${readBackendPort()}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    testTimeout: 20_000,
    restoreMocks: true,
    unstubGlobals: true,
  },
});

/**
 * 只取根目錄 .env 的 PORT，這裡的值不會進入前端程式。
 * 不使用 Vite 的 loadEnv：它會一併採用 NODE_ENV=development，使正式版打包成開發版的 React。
 */
function readBackendPort(): string {
  const envFile = join(import.meta.dirname, '../.env');
  const env = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
  return env.PORT ?? '3000';
}
