const { test, expect } = require('@playwright/test');

test.describe('Phase 2 Public Website Verification', () => {
  test('home page renders the public website without console errors or horizontal overflow', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/StudyHub/);
    await expect(page.getByRole('heading', { level: 1, name: /Học điều bạn cần/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Điều bạn có thể muốn biết' })).toBeVisible();
    await expect(page.getByText('StudyHub chưa công bố giá Premium')).toBeVisible();
    await expect(page.locator('main > section')).toHaveCount(13);

    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('About and AI public pages render and link back into the ecosystem', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1, name: /Kết nối tri thức/ })).toBeVisible();
    await page.getByRole('link', { name: /StudyHub AI/ }).last().click();
    await expect(page).toHaveURL(/\/ai$/);
    await expect(page.getByRole('heading', { level: 1, name: /Một trợ lý để/ })).toBeVisible();
    await expect(page.getByText('Số lượt sử dụng, chu kỳ đặt lại và giá gói Premium chưa được xác nhận.')).toBeVisible();
  });

  test('StudyHub AI introduction links into the Portal workspace', async ({ page }) => {
    await page.goto('/ai');
    await expect(page.locator('.sh-final-cta a').first()).toHaveAttribute('href', '/ai/workspace');
  });

  test('all public pages avoid horizontal overflow at each configured viewport', async ({ page }) => {
    for (const route of ['/', '/about', '/ai']) {
      await page.goto(route);
      const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(hasHorizontalOverflow, `${route} should fit the viewport`).toBe(false);
    }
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
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: /Quay về trang chủ/ }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
