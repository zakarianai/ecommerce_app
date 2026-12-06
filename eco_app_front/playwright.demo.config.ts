import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/demo.journeys.spec.ts',
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4201',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-demo',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1365, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm run start:demo -- --host 127.0.0.1 --port 4201',
    url: 'http://127.0.0.1:4201',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
