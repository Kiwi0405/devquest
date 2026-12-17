import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end checks (Phase 9). They run against a production build served with the same security headers as
 * Vercel (`vercel.json`, via `scripts/serve-dist.mjs`), built without Supabase settings so no test can reach a
 * real account project. Account tests that need a backend are opt-in: see docs/VERIFICATION.md.
 *
 *   npm run test:e2e
 */
const PORT = Number(process.env.E2E_PORT ?? 4173)
const executablePath = process.env.PW_CHROMIUM_PATH || undefined

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'off',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build:e2e && node scripts/serve-dist.mjs dist-e2e ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
})
