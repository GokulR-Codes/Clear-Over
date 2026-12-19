import { defineConfig } from '@playwright/test';
const baseURL = process.env.PLANNER_URL || 'http://127.0.0.1:5173';
export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  expect: { timeout: 12000 },
  workers: 2,
  outputDir: '.local/clear-qa/test-results',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 720 },
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } },
    { name: 'edge', use: { browserName: 'chromium', channel: 'msedge' } },
  ],
});
