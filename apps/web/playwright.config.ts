import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${PORT}`;

// The E2E suite runs against the real Next.js app but never needs a real
// Supabase project: the server is started with an unreachable Supabase URL,
// so server-side auth checks see "no user", and browser-side Supabase Auth
// calls are intercepted per test with `page.route`.
const E2E_SUPABASE_URL = 'http://127.0.0.1:59999';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // `next dev` compiles each route on first request; keep parallelism low
  // and timeouts generous so cold compiles don't time out.
  workers: 2,
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    navigationTimeout: 60_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: baseURL,
    // Never reuse an already running dev server: it would not have the dummy
    // Supabase env, so test submissions could reach a real project.
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: E2E_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-anon-key',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
});

export { E2E_SUPABASE_URL };
