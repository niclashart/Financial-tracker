import { expect, test } from '@playwright/test';
import { E2E_SUPABASE_URL } from '../playwright.config';

// The browser talks to Supabase Auth directly. These tests intercept those
// requests so the form behaviour can be checked without a real project.

test.describe('login form', () => {
  test('shows the error returned by Supabase for bad credentials', async ({ page }) => {
    let requestBody: Record<string, unknown> | null = null;
    await page.route(`${E2E_SUPABASE_URL}/auth/v1/token?grant_type=password`, async (route) => {
      requestBody = route.request().postDataJSON();
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 400,
          error_code: 'invalid_credentials',
          msg: 'Invalid login credentials',
        }),
      });
    });

    await page.goto('/auth/login');
    await page.getByLabel('E-Mail').fill('someone@example.com');
    await page.getByLabel('Passwort').fill('wrong-password');
    await page.getByRole('button', { name: 'Anmelden', exact: true }).click();

    await expect(page.getByText('Invalid login credentials')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login$/);
    expect(requestBody).toMatchObject({ email: 'someone@example.com', password: 'wrong-password' });
  });
});

test.describe('sign-up form', () => {
  test('shows the confirmation screen after a successful sign-up', async ({ page }) => {
    let requestBody: Record<string, unknown> | null = null;
    await page.route(`${E2E_SUPABASE_URL}/auth/v1/signup**`, async (route) => {
      requestBody = route.request().postDataJSON();
      // Shape of a sign-up response when email confirmation is required:
      // a user object without a session.
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '00000000-0000-0000-0000-000000000001',
          aud: 'authenticated',
          role: 'authenticated',
          email: 'new-user@example.com',
          app_metadata: { provider: 'email', providers: ['email'] },
          user_metadata: {},
          identities: [],
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        }),
      });
    });

    await page.goto('/auth/signup');
    await page.getByLabel('E-Mail').fill('new-user@example.com');
    await page.getByLabel('Passwort').fill('a-strong-password');
    await page.getByRole('button', { name: 'Konto erstellen' }).click();

    await expect(page.getByRole('heading', { name: 'Prüfe deine E-Mails' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zurück zur Anmeldung' })).toHaveAttribute('href', '/auth/login');
    expect(requestBody).toMatchObject({ email: 'new-user@example.com', password: 'a-strong-password' });
  });

  test('shows the error returned by Supabase when sign-up fails', async ({ page }) => {
    await page.route(`${E2E_SUPABASE_URL}/auth/v1/signup**`, async (route) => {
      await route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 422,
          error_code: 'user_already_exists',
          msg: 'User already registered',
        }),
      });
    });

    await page.goto('/auth/signup');
    await page.getByLabel('E-Mail').fill('taken@example.com');
    await page.getByLabel('Passwort').fill('a-strong-password');
    await page.getByRole('button', { name: 'Konto erstellen' }).click();

    await expect(page.getByText('User already registered')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Prüfe deine E-Mails' })).toHaveCount(0);
  });
});
