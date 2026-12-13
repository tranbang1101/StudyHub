const path = require('node:path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');

const mockEnabled = process.env.AI_E2E_MOCK === '1';
const dbPath = path.resolve(__dirname, '../../data/studyhub.e2e.db');

async function createLearner(page) {
  await page.goto('/register');
  await page.locator('#register-full-name').fill('AI Workspace Learner');
  await page.locator('#register-email').fill(`ai-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`);
  await page.locator('#register-password').fill('studyhub-ai-secure-pass');
  await page.locator('#register-confirm-password').fill('studyhub-ai-secure-pass');
  await page.locator('form[action="/register"] button[type="submit"]').click();
  await expect(page).toHaveURL(/\/$/);
}

test.describe('StudyHub AI Workspace', () => {
  test('shows configuration guidance and keeps chat disabled when the provider is not configured', async ({ page }) => {
    test.skip(mockEnabled, 'The full E2E runner supplies a test-only AI provider.');
    await createLearner(page);
    await page.goto('/ai/workspace');
    await expect(page.getByRole('heading', { name: /không gian ai/i })).toBeVisible();
    await expect(page.locator('[data-ai-workspace]')).toContainText(/\.env/);
    await page.getByRole('button', { name: /cuộc trò chuyện mới/i }).click();
    await expect(page).toHaveURL(/\/ai\/workspace\/conversations\/\d+$/);
    await expect(page.locator('#ai-prompt')).toBeDisabled();
    await expect(page.locator('[data-ai-composer] button[type="submit"]')).toBeDisabled();
  });

  test('sends, persists and retries a real backend response without duplicating the prompt', async ({ page }) => {
    test.skip(!mockEnabled, 'Requires test-runner.js and its isolated mock AI provider.');
    await createLearner(page);
    await page.goto('/ai/workspace');
    await page.getByRole('button', { name: /cuộc trò chuyện mới/i }).click();
    await expect(page).toHaveURL(/\/ai\/workspace\/conversations\/\d+$/);

    await page.locator('#ai-prompt').fill('Explain a database index briefly.');
    await page.locator('[data-ai-composer] button[type="submit"]').click();
    await expect(page.locator('[data-ai-message-list]')).toContainText('Phản hồi AI giả lập cho kiểm thử.');
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(2);

    const prompt = `__mock_429__${Date.now()}`;
    await page.locator('#ai-prompt').fill(prompt);
    await page.locator('[data-ai-composer] button[type="submit"]').click();
    await expect(page.locator('[data-ai-feedback]')).toContainText(/giới hạn/i);
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(3);
    await page.locator('[data-ai-retry-form] button[type="submit"]').click();
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(4);
    await expect(page.locator('[data-ai-message-list]')).toContainText('Phản hồi AI giả lập cho kiểm thử.');

    await page.reload();
    await expect(page.locator('[data-ai-message-list]')).toContainText(prompt);
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(4);
  });

  test('keeps connection testing admin-only and never returns secrets', async ({ page, browser }) => {
    test.skip(!mockEnabled, 'Requires test-runner.js and its isolated mock AI provider.');
    await createLearner(page);
    const learnerStatus = await page.evaluate(async () => {
      const csrf = document.querySelector('input[name="_csrf"]')?.value;
      const response = await fetch('/ai/workspace/connection-test', { method: 'POST', body: new URLSearchParams({ _csrf: csrf }) });
      return response.status;
    });
    expect(learnerStatus).toBe(403);

    const db = new Database(dbPath);
    let adminEmail;
    try {
      const roleId = db.prepare("SELECT id FROM roles WHERE code='admin'").get().id;
      const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
      adminEmail = `ai-admin-${Date.now()}@example.test`;
      db.prepare(`INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id)
        VALUES(?,?,?, ?, ?)`)
        .run(adminEmail, bcrypt.hashSync('studyhub-ai-admin-pass', 4), 'AI Test Admin', roleId, tierId);
    } finally { db.close(); }

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto('/login');
    await adminPage.locator('#login-email').fill(adminEmail);
    await adminPage.locator('#login-password').fill('studyhub-ai-admin-pass');
    await adminPage.locator('form[action="/login"] button[type="submit"]').click();
    await expect(adminPage).toHaveURL(/\/$/);
    await adminPage.goto('/ai/workspace');
    await adminPage.locator('[data-ai-connection-test] button[type="submit"]').click();
    await expect(adminPage.locator('[data-ai-feedback]')).toContainText(/kết nối thành công/i);
    const payload = await adminPage.evaluate(async () => (await fetch('/ai/workspace/status')).json());
    expect(payload).toMatchObject({ configured: true, provider: 'OpenAI-compatible', model: 'studyhub-test-model' });
    expect(JSON.stringify(payload)).not.toMatch(/api.?key|secret/i);
    await adminContext.close();
  });

  test('requires authentication for workspace access', async ({ page }) => {
    const response = await page.goto('/ai/workspace');
    expect(response.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
