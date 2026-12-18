const { test, expect } = require('@playwright/test');
const { createTestLearner, getCsrfToken, uniqueEmail } = require('./helpers/auth');

async function getLatestEmail(request, subject) {
  const response = await request.get('/__test/mailbox');
  expect(response.status()).toBe(200);
  const { messages } = await response.json();
  const message = messages.slice().reverse().find((item) => item.subject === subject);
  expect(message).toBeTruthy();
  const url = message.text.match(/https?:\/\/\S+/)?.[0];
  expect(url).toBeTruthy();
  return { message, url };
}

test.describe('Phase 3 account lifecycle', () => {
  test('keeps new registration disabled without collecting legal agreement', async ({ page, request }) => {
    const email = uniqueEmail('paused-registration');
    await page.goto('/register');
    await expect(page.locator('.sh-auth-main .sh-alert[role="status"]')).toContainText('Đăng ký đang tạm hoãn');
    await expect(page.locator('input[name="termsAccepted"]')).toHaveCount(0);
    await page.locator('#register-full-name').fill('Paused Registration');
    await page.locator('#register-email').fill(email);
    await page.locator('#register-password').fill('studyhub-valid-registration-password');
    await page.locator('#register-confirm-password').fill('studyhub-valid-registration-password');
    await page.locator('form[action="/register"] button[type="submit"]').click();
    await expect(page.locator('.sh-auth-main .sh-alert[role="status"]')).toContainText('công bố');

    const csrfToken = await getCsrfToken(request);
    const fixture = await request.post('/__test/users', {
      data: {
        _csrf: csrfToken,
        fullName: 'Paused Registration',
        email,
        password: 'studyhub-valid-registration-password',
        confirmPassword: 'studyhub-valid-registration-password',
        role: 'admin',
        emailVerified: true
      }
    });
    expect(fixture.status()).toBe(201);
  });

  test('verifies an email with a one-use token before allowing sign-in', async ({ page, request }) => {
    const user = await createTestLearner(request, { emailVerified: false });
    await page.goto('/login');
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill(user.password);
    await page.locator('form[action="/login"] button[type="submit"]').click();
    await expect(page.getByRole('alert')).toContainText('chưa được xác minh');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/verify-email/pending');
    await page.locator('#verify-resend-email').fill(user.email);
    await page.locator('form[action="/verify-email/resend"] button[type="submit"]').click();
    await expect(page.locator('.sh-auth-main [role="status"]')).toContainText('Nếu tài khoản cần xác minh');
    const { url } = await getLatestEmail(request, 'Xác minh email StudyHub');

    await page.goto(url);
    await page.getByRole('button', { name: 'Xác minh email' }).click();
    await expect(page).toHaveURL(/\/login\?verified=1$/);
    await expect(page.getByRole('alert')).toContainText('Email đã được xác minh');
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill(user.password);
    await page.locator('form[action="/login"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/);

    const reused = await request.get(url);
    expect(reused.status()).toBe(410);
  });

  test('uses a generic reset response, expires one-use tokens and revokes existing sessions', async ({ page, browser, request }) => {
    const user = await createTestLearner(request);
    const oldContext = await browser.newContext({ baseURL: 'http://127.0.0.1:3102' });
    const oldSession = await oldContext.newPage();
    await oldSession.goto('/login');
    await oldSession.locator('#login-email').fill(user.email);
    await oldSession.locator('#login-password').fill(user.password);
    await oldSession.locator('form[action="/login"] button[type="submit"]').click();
    await expect(oldSession).toHaveURL(/\/$/);

    await page.goto('/forgot-password');
    await page.locator('#forgot-email').fill(user.email);
    await page.locator('form[action="/forgot-password"] button[type="submit"]').click();
    await expect(page.locator('.sh-auth-main [role="status"]')).toContainText('Nếu địa chỉ này có tài khoản');
    const { url } = await getLatestEmail(request, 'Đặt lại mật khẩu StudyHub');

    await page.goto('/reset-password?token=invalid-token');
    await expect(page.getByRole('alert')).toContainText('không hợp lệ');
    await page.goto(url);
    await page.locator('#reset-password').fill('studyhub-new-secure-password');
    await page.locator('#reset-confirm-password').fill('studyhub-new-secure-password');
    await page.locator('form[action="/reset-password"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/login\?passwordReset=1$/);

    await oldSession.goto('/profile');
    await expect(oldSession).toHaveURL(/\/login\?next=/);
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill('studyhub-new-secure-password');
    await page.locator('form[action="/login"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/);
    await oldContext.close();
  });

  test('remembers a verified user only in an HttpOnly cookie and revokes it on logout', async ({ page, context, request }) => {
    const user = await createTestLearner(request);
    await page.goto('/login');
    await page.locator('#login-email').fill(user.email);
    await page.locator('#login-password').fill(user.password);
    await page.locator('input[name="rememberMe"]').check();
    await page.locator('form[action="/login"] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/$/);
    const rememberCookie = (await context.cookies()).find((cookie) => cookie.name === 'studyhub.remember');
    expect(rememberCookie).toBeTruthy();
    expect(rememberCookie.httpOnly).toBe(true);
    expect(rememberCookie.sameSite).toBe('Lax');

    await context.clearCookies({ name: 'studyhub.sid' });
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('heading', { name: 'Thông tin của bạn' })).toBeVisible();
    if (await page.evaluate(() => window.innerWidth < 1024)) {
      await page.locator('button[data-sh-drawer-open="sh-mobile-nav-drawer"]').click();
    }
    const logoutResponsePromise = page.waitForResponse((response) =>
      response.request().method() === 'POST' && new URL(response.url()).pathname === '/logout');
    await page.locator('form[action="/logout"] button[type="submit"]:visible').click();
    const logoutResponse = await logoutResponsePromise;
    expect(logoutResponse.status()).toBe(302);
    expect((await logoutResponse.allHeaders())['set-cookie'] || '').toContain('studyhub.remember=;');
    await expect(page).toHaveURL(/\/login\?loggedOut=1$/);
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login\?next=/);
    const remainingRememberCookies = (await context.cookies()).filter((cookie) => cookie.name === 'studyhub.remember');
    expect(remainingRememberCookies).toEqual([]);
  });

  test('localizes auth controls and reports unconfigured Google OAuth without faking login', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('button.sh-auth-google')).toBeDisabled();
    await page.locator('.sh-language-switcher:visible [data-sh-language="en"]').click();
    await expect(page.locator('#login-title')).toHaveText('Sign in');
    await expect(page.locator('a[href="/forgot-password"]')).toHaveText('Forgot password?');
    await page.goto('/auth/google');
    await expect(page).toHaveURL(/\/login\?google=unavailable$/);
    await page.locator('.sh-language-switcher:visible [data-sh-language="en"]').click();
    await expect(page.getByRole('alert')).toContainText('not configured');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
