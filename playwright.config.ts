import { defineConfig, devices } from '@playwright/test';

/* Clicks through the finished build, on a computer and on an Android phone. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: { baseURL: 'http://localhost:4300', locale: 'sk-SK' },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'node e2e/server.mjs', port: 4300, reuseExistingServer: false },
});
