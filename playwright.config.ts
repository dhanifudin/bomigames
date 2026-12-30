import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 240_000,
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined }, baseURL: 'http://localhost:4173', viewport: { width: 390, height: 780 }, hasTouch: true },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: false },
});
