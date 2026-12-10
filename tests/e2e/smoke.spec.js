const { test, expect } = require('@playwright/test');

test.describe('Phase 0 Application Verification', () => {
  test('home page renders cleanly with database metadata and no console errors', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    await expect(page).toHaveTitle(/StudyHub/);
    await expect(page.getByRole('heading', { level: 1, name: 'StudyHub' })).toBeVisible();
    await expect(page.locator('#main-content').getByText('Kết nối tri thức, kiến tạo hành trình học tập.', { exact: true })).toBeVisible();
    await expect(page.getByText('Đang hoạt động')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('health endpoint reports connected SQLite database', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.status()).toBe(200);

    const payload = await response.json();
    expect(payload.status).toBe('ok');
    expect(payload.database.connected).toBe(true);
    expect(payload.database.migrationsApplied).toBeGreaterThanOrEqual(1);
  });

  test('unknown route renders accessible 404 page with working home link', async ({ page }) => {
    const response = await page.goto('/route-chua-ton-tai');
    expect(response.status()).toBe(404);

    await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeVisible();
    await page.getByRole('link', { name: 'Quay về trang chủ' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
