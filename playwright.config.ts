import { defineConfig, devices } from '@playwright/test'

const WEB_URL = 'http://127.0.0.1:5173'
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  workers: 4,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: ['--host-resolver-rules=MAP *.googleapis.com ~NOTFOUND'] },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: WEB_URL,
    reuseExistingServer: !isCI,
    env: {
      VITE_USE_EMULATORS: 'true',
      VITE_FIREBASE_API_KEY: 'emulator',
      VITE_FIREBASE_AUTH_DOMAIN: 'yapper-162c0.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'yapper-162c0',
      VITE_FIREBASE_STORAGE_BUCKET: 'yapper-162c0.firebasestorage.app',
      VITE_FIREBASE_MESSAGING_SENDER_ID: 'emulator',
      VITE_FIREBASE_APP_ID: 'emulator',
    },
  },
})
