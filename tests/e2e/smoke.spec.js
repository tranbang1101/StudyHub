const { test, expect } = require('@playwright/test');
const { getAccessibilityIssues } = require('./accessibility-helper');

test.describe('Phase 2 Public Website Verification', () => {
  test('home page renders the public website without console errors or horizontal overflow', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/StudyHub/);
    await expect(page.locator('#home-title')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Điều bạn có thể muốn biết' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Thông tin gói tài khoản đang được xác nhận' })).toBeVisible();
    await expect(page.getByText('Quyền lợi, giá, hạn mức AI và chu kỳ đặt lại của các gói Free/Premium chưa được xác nhận để hiển thị công khai.')).toBeVisible();
    await expect(page.locator('main > section')).toHaveCount(14);

    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('About and AI public pages render and link back into the ecosystem', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('body')).toHaveClass(/sh-about-refresh/);
    await expect(page.getByRole('heading', { level: 1, name: /Kết nối tri thức/ })).toBeVisible();
    await page.getByRole('link', { name: /StudyHub AI/ }).last().click();
    await expect(page).toHaveURL(/\/ai$/);
    await expect(page.locator('body')).toHaveClass(/sh-ai-intro-refresh/);
    await expect(page.getByRole('heading', { level: 1, name: /Một trợ lý để/ })).toBeVisible();
    await expect(page.getByText('Quyền truy cập AI, hạn mức và giá theo từng gói chưa được xác nhận để công bố.')).toBeVisible();
  });

  test('StudyHub AI introduction links into the Portal workspace', async ({ page }) => {
    await page.goto('/ai');
    const portalWorkspaceUrl = new URL(await page.locator('.sh-final-cta a').first().getAttribute('href'));
    expect(portalWorkspaceUrl.origin).toBe('http://studyhub.app.local:3102');
    expect(portalWorkspaceUrl.pathname).toBe('/ai/workspace');
  });

  test('all public pages avoid horizontal overflow at each configured viewport', async ({ page }) => {
    for (const route of ['/', '/about', '/ai', '/contact', '/privacy-policy', '/terms-of-service', '/lecturers']) {
      await page.goto(route);
      const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(hasHorizontalOverflow, `${route} should fit the viewport`).toBe(false);
    }
  });

  test('public navigation and controls have accessible names and images define alt text', async ({ page }) => {
    const routes = ['/', '/about', '/courses', '/ai', '/contact', '/privacy-policy', '/terms-of-service', '/lecturers'];
    for (const route of routes) {
      await page.goto(route);
      const issues = await getAccessibilityIssues(page);
      expect(issues.unnamedControls, `${route} has unlabeled controls`).toEqual([]);
      expect(issues.imagesWithoutAlt, `${route} has images without an alt attribute`).toEqual([]);
    }

    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.locator('.sh-skip-link')).toBeFocused();
    const focusRing = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2;
    });
    expect(focusRing, 'keyboard focus should remain visible').toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  });

  test('mobile navigation drawer traps keyboard focus and restores it when closed', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Mở menu điều hướng' });
    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Menu điều hướng di động' });
    await expect(drawer).toBeVisible();
    const focusable = drawer.locator('a[href],button:not([disabled])');
    const first = focusable.first();
    const last = focusable.last();
    await expect(page.getByRole('button', { name: 'Đóng menu' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(last).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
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
