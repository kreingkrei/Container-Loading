import { test, expect } from '@playwright/test';

const ADMIN   = { email: 'admin@cargo.com',   password: 'Admin1234!' };
const MANAGER = { email: 'manager@cargo.com', password: 'Manager1234!' };
const USER    = { email: 'demo@cargo.com',     password: 'User1234!' };

async function login(page, creds) {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(creds.email);
  await page.getByPlaceholder('••••••••').fill(creds.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
}

test.describe('RBAC', () => {
  test('admin can access dashboard after login', async ({ page }) => {
    await login(page, ADMIN);
    await expect(page).not.toHaveURL(/login/);
  });

  test('manager can access dashboard after login', async ({ page }) => {
    await login(page, MANAGER);
    await expect(page).not.toHaveURL(/login/);
  });

  test('regular user can access dashboard after login', async ({ page }) => {
    await login(page, USER);
    await expect(page).not.toHaveURL(/login/);
  });

  test('unauthenticated user cannot access /reports', async ({ page }) => {
    await page.goto('/reports');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/login/);
  });

  test('unauthenticated user cannot access /shipments', async ({ page }) => {
    await page.goto('/shipments');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/login/);
  });

  test('unauthenticated user cannot access /containers', async ({ page }) => {
    await page.goto('/containers');
    await page.waitForURL('**/login', { timeout: 5000 });
    await expect(page).toHaveURL(/login/);
  });

  test('shared report page is accessible without login', async ({ page }) => {
    // The shared report page itself loads (even with invalid token, it should not redirect to login)
    await page.goto('/shared-report/some-fake-token');
    await page.waitForTimeout(2000);
    // Should NOT be on the login page
    await expect(page).not.toHaveURL(/\/login/);
  });
});
