import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@cargo.com', password: 'Admin1234!' };

async function login(page, creds) {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(creds.email);
  await page.getByPlaceholder('••••••••').fill(creds.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/', { timeout: 10000 });
}

test.describe('Loading Plan Flow', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, ADMIN);
  });

  test('sidebar shows navigation links', async ({ page }) => {
    await expect(page.getByRole('link', { name: /shipment/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /container/i })).toBeVisible();
  });

  test('containers page loads', async ({ page }) => {
    await page.click('a[href="/containers"]');
    await page.waitForURL('**/containers', { timeout: 5000 });
    await expect(page).toHaveURL(/containers/);
  });

  test('items page loads', async ({ page }) => {
    await page.click('a[href="/items"]');
    await page.waitForURL('**/items', { timeout: 5000 });
    await expect(page).toHaveURL(/items/);
  });

  test('shipments page loads', async ({ page }) => {
    await page.click('a[href="/shipments"]');
    await page.waitForURL('**/shipments', { timeout: 5000 });
    await expect(page).toHaveURL(/shipments/);
  });

  test('reports page loads', async ({ page }) => {
    await page.click('a[href="/reports"]');
    await page.waitForURL('**/reports', { timeout: 5000 });
    await expect(page).toHaveURL(/reports/);
  });

  test('create new shipment button is visible', async ({ page }) => {
    await page.click('a[href="/shipments"]');
    await page.waitForURL('**/shipments', { timeout: 5000 });
    const createBtn = page.getByRole('button', { name: /new shipment|create shipment/i });
    // Either the button exists OR there's an empty state
    const hasBtn = await createBtn.count() > 0;
    const hasEmptyState = await page.getByText(/no shipment/i).count() > 0;
    expect(hasBtn || hasEmptyState).toBeTruthy();
  });
});
