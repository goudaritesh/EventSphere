import { defineConfig } from '@playwright/test';

const isCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: {
    timeout: 10000,
  },
  reporter: [['list']],
  globalSetup: './e2e/globalSetup.js',
  use: {
    baseURL: 'http://localhost:5174',
    ...(isCi ? {} : { channel: 'chrome' }),
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 800 },
  },
  webServer: [
    {
      command: 'node src/server.js',
      cwd: '../backend',
      url: 'http://127.0.0.1:5005/api/health',
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'development',
        PORT: '5005',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/eventsphere_e2e',
        JWT_SECRET: 'playwright_e2e_jwt_secret_for_eventsphere',
        JWT_EXPIRES_IN: '1d',
        CLIENT_URL: 'http://localhost:5174',
      },
    },
    {
      command: 'npx vite --port 5174',
      cwd: '.',
      url: 'http://localhost:5174/login',
      reuseExistingServer: false,
      env: {
        VITE_API_URL: 'http://127.0.0.1:5005/api',
      },
    },
  ],
});
