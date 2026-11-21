import { expect, test } from '@playwright/test';

// Every route outside `/`, `/auth/*`, `/pricing` and `/api/webhooks/*` is
// protected by `src/middleware.ts`. Without a session the user must land on
// the login page.
const protectedRoutes = [
  '/dashboard',
  '/transactions',
  '/budgets',
  '/investments',
  '/subscriptions',
  '/goals',
  '/insurance',
  '/tax',
  '/reports',
  '/settings',
];

test.describe('auth guard', () => {
  for (const route of protectedRoutes) {
    test(`${route} redirects to login when signed out`, async ({ page }) => {
      await page.goto(route);

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(page.getByText('Sign in to your account')).toBeVisible();
    });
  }
});
