const { test, expect } = require('@playwright/test');

test.describe('Phase 3 Authentication', () => {
  test('registers a Learner, updates the profile, and logs out', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Họ và tên').fill('Learner E2E');
    await page.getByLabel('Email').fill(`learner-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`);
    await page.getByLabel('Mật khẩu', { exact: true }).fill('studyhub-e2e-secure-pass');
    await page.getByLabel('Nhập lại mật khẩu').fill('studyhub-e2e-secure-pass');
    await page.getByRole('button', { name: 'Tạo tài khoản' }).last().click();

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
