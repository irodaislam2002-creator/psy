import { defineConfig, devices } from '@playwright/test';

const PORT = 3200;

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    screenshot: 'off',
    launchOptions: { executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    // Сборка выполняется отдельно: npm run e2e собирает проект перед запуском.
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      PGLITE_DIR: 'memory',
      DATABASE_URL: '',
      LLM_PROVIDER: 'mock',
      RATE_LIMIT_OFF: '1',
      ADMIN_PASSWORD: 'admin12345',
      SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret-123456',
      SITE_URL: `http://localhost:${PORT}`,
    },
  },
});
