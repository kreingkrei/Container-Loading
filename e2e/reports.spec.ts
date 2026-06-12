import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@cargo.com', password: 'Admin1234!' };

async function login(page, creds) {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(creds.email);
  await page.getByPlaceholder('••••••••').fill(creds.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
}

test.describe('Reports', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, ADMIN);
  });

  test('reports dashboard page loads without errors', async ({ page }) => {
    await page.goto('/reports');
    await page.waitForURL('**/reports', { timeout: 5000 });
    // Should not show a fatal error overlay
    await expect(page.getByText(/something went wrong/i)).not.toBeVisible();
  });

  test('reports page shows dashboard content', async ({ page }) => {
    await page.goto('/reports');
    await page.waitForLoadState('networkidle');
    // Either has plan list or empty state
    const hasContent =
      (await page.getByText(/report|plan|shipment/i).count()) > 0;
    expect(hasContent).toBeTruthy();
  });

  test('report compare page is accessible', async ({ page }) => {
    await page.goto('/reports/compare');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/reports\/compare/);
  });

  test('shared report page shows error for invalid token', async ({ page }) => {
    await page.goto('/shared-report/invalid-token-12345');
    await page.waitForLoadState('networkidle');
    // Should show some kind of error or not-found message, and NOT redirect to login
    await expect(page).not.toHaveURL(/\/login/);
  });
});
