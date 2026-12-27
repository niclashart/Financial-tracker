import { expect, test } from '@playwright/test';

test.describe('public pages', () => {
  test('root sends a signed-out visitor to the login page', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('login page shows the sign-in form', async ({ page }) => {
    await page.goto('/auth/login');

    await expect(page.getByText('Melde dich an')).toBeVisible();
    await expect(page.getByLabel('E-Mail')).toBeVisible();
    await expect(page.getByLabel('Passwort')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeEnabled();
  });

  test('sign-up page shows the registration form', async ({ page }) => {
    await page.goto('/auth/signup');

    await expect(page.getByLabel('E-Mail')).toBeVisible();
    await expect(page.getByLabel('Passwort')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Konto erstellen' })).toBeEnabled();
  });
});
