import { expect, test } from '@playwright/test';

test.describe('public pages', () => {
  test('landing page renders and links to sign-up and login', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('FinanceOS');
    await expect(page.locator('a[href="/auth/signup"]').first()).toBeVisible();
    await expect(page.locator('a[href="/auth/login"]').first()).toBeVisible();
  });

  test('landing page navigates to the pricing page', async ({ page }) => {
    await page.goto('/');
    await page.locator('header a[href="/pricing"]').first().click();

    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Simple, transparent pricing.');
  });

  test('login page shows the sign-in form', async ({ page }) => {
    await page.goto('/auth/login');

    await expect(page.getByText('Sign in to your account')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  });

  test('sign-up page shows the registration form', async ({ page }) => {
    await page.goto('/auth/signup');

    await expect(page.getByText('Create your account')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });
});
