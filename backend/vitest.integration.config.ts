import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/setup/global-setup.ts'],
    setupFiles: ['test/setup/use-test-env.ts'],
    // 所有測試共用一個資料庫，同時執行會互相影響
    fileParallelism: false,
  },
});
