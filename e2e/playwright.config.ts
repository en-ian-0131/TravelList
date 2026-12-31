import { defineConfig, devices } from 'playwright/test';

// 測試 Docker 完整環境時設為 http://localhost:8080
const externalUrl = process.env.E2E_BASE_URL;
const baseURL = externalUrl ?? 'http://localhost:5173';

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL, locale: 'zh-TW', trace: 'retain-on-failure' },
  projects: [
    { name: '桌面', use: devices['Desktop Chrome'] },
    // 需求文件支援的最小寬度
    { name: '手機', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
  ],
  webServer: externalUrl
    ? undefined
    : {
        command: 'npm run dev',
        cwd: '..',
        // 未登入時回應 401，代表前後端都已就緒
        url: `${baseURL}/api/auth/me`,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
