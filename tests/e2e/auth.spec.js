const { test, expect } = require('@playwright/test');

test.describe('Phase 3 Authentication', () => {
  test('navigates between About, AI, learner portal and AI workspace after registration', async ({ page }, testInfo) => {
    const email = `navigation-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    const mobile = testInfo.project.name !== 'desktop-chromium';
    const mobileLink = (href) => page.locator(`#sh-mobile-nav-drawer a[href="${href}"]`);
    const openMobileMenu = async () => page.locator('button[data-sh-drawer-open="sh-mobile-nav-drawer"]').click();
    await page.goto('/register');
    await page.locator('#register-full-name').fill('Navigation Learner');
    await page.locator('#register-email').fill(email);
    await page.locator('#register-password').fill('studyhub-navigation-secure-pass');
    await page.locator('#register-confirm-password').fill('studyhub-navigation-secure-pass');
    await page.locator('form[action="/register"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/);

    if (mobile) {
      await openMobileMenu();
      await mobileLink('/about').click();
    } else {
      await page.locator('.sh-nav-desktop a[href="/about"]').click();
    }
    await expect(page).toHaveURL(/\/about$/);

    if (mobile) {
      await openMobileMenu();
      await mobileLink('/ai').click();
    } else {
      await page.locator('[data-sh-dropdown-trigger]').click();
      await page.locator('.sh-dropdown-menu a[href="/ai"]').click();
    }
    await expect(page).toHaveURL(/\/ai$/);

    if (mobile) {
      await openMobileMenu();
      await mobileLink('/portal').click();
    } else {
      await page.locator('.sh-header-actions a[href="/portal"]').click();
    }
    await expect(page).toHaveURL(/\/portal$/);

    await page.locator('.sh-portal-nav a[href="/ai/workspace"]').click();
    await expect(page).toHaveURL(/\/ai\/workspace$/);
    await expect(page.locator('.sh-ai-empty')).toBeVisible();
  });

  test('registers a Learner, updates the profile, and logs out', async ({ page }) => {
    const email = `learner-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Learner E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill('studyhub-e2e-secure-pass');
    await page.getByLabel('Nhập lại mật khẩu').fill('studyhub-e2e-secure-pass');
    await page.getByRole('button', { name: 'Tạo tài khoản' }).last().click();

    await expect(page).toHaveURL(/\/$/);
    if (await page.evaluate(() => window.innerWidth < 1024)) {
      await page.locator('button[data-sh-drawer-open="sh-mobile-nav-drawer"]').click();
      await page.locator('#sh-mobile-nav-drawer a[href="/profile"]').click();
    } else {
      await page.locator('.sh-header-actions a[href="/profile"]').click();
    }
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('heading', { name: 'Thông tin của bạn' })).toBeVisible();
    await expect(page.getByLabel('Vai trò')).toHaveValue('Learner');
    await expect(page.getByText('Gói Free')).toBeVisible();

    await page.getByLabel('Họ và tên').fill('Updated Learner');
    await page.getByLabel('Giới thiệu').fill('Testing the StudyHub profile.');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByRole('status')).toContainText('đã được cập nhật');

    if (await page.evaluate(() => window.innerWidth < 1024)) {
      await page.getByRole('button', { name: 'Mở menu điều hướng' }).click();
    }
    await page.getByRole('button', { name: 'Đăng xuất' }).last().click();
    await expect(page).toHaveURL(/\/login\?loggedOut=1$/);
    await expect(page.getByRole('alert')).toContainText('Bạn đã đăng xuất.');

    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill('studyhub-e2e-secure-pass');
    await page.locator('form[action="/login"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('shows a generic message for invalid login credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('unknown@example.test');
    await page.getByLabel('Mật khẩu').fill('incorrect-password');
    await page.getByRole('button', { name: 'Đăng nhập' }).last().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('alert')).toContainText('Email hoặc mật khẩu chưa chính xác.');
  });

  test('requires a valid CSRF token for state-changing auth requests', async ({ request }) => {
    const response = await request.post('/logout', { form: {} });
    expect(response.status()).toBe(403);
  });
});
