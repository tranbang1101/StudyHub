const path = require('node:path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');
const { loginTestLearner } = require('./helpers/auth');

const mockEnabled = process.env.AI_E2E_MOCK === '1';
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');

async function createLearner(page, request) {
  await loginTestLearner(page, request, { fullName: 'AI Workspace Learner' });
}

test.describe('StudyHub AI Workspace', () => {
  test('shows configuration guidance and keeps chat disabled when the provider is not configured', async ({ page, request }) => {
    test.skip(mockEnabled, 'The full E2E runner supplies a test-only AI provider.');
    await createLearner(page, request);
    await page.goto('/ai/workspace');
    await expect(page.getByRole('heading', { name: /không gian ai/i })).toBeVisible();
    await expect(page.locator('[data-ai-workspace]')).toContainText(/\.env/);
    await page.getByRole('button', { name: /cuộc trò chuyện mới/i }).click();
    await expect(page).toHaveURL(/\/ai\/workspace\/conversations\/\d+$/);
    await expect(page.locator('#ai-prompt')).toBeDisabled();
    await expect(page.locator('[data-ai-composer] button[type="submit"]')).toBeDisabled();
  });

  test('sends, persists and retries a real backend response without duplicating the prompt', async ({ page, request }) => {
    test.skip(!mockEnabled, 'Requires test-runner.js and its isolated mock AI provider.');
    await createLearner(page, request);
    const translationRequests = [];
    page.on('request', (request) => {
      if (/gtranslate|translate\.google/i.test(request.url())) translationRequests.push(request.url());
    });
    await page.goto('/ai/workspace');
    await page.getByRole('button', { name: /cuộc trò chuyện mới/i }).click();
    await expect(page).toHaveURL(/\/ai\/workspace\/conversations\/\d+$/);
    const languageSwitcher = page.locator('.sh-language-switcher:visible');
    await languageSwitcher.locator('button[data-sh-language="en"]').click();
    await expect(page.locator('.sh-ai-empty h2')).toHaveText('Learn more deeply together');
    await languageSwitcher.locator('button[data-sh-language="vi"]').click();
    await expect(page.locator('.sh-ai-empty h2')).toHaveText('Cùng học sâu hơn');
    await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
    await expect(page.locator('script[src^="https://cdn.gtranslate.net/"]')).toHaveCount(0);
    await expect(page.locator('.sh-language-switcher:visible')).toHaveCount(1);
    await expect(page.locator('.sh-language-switcher:visible')).toHaveAttribute('data-translation-mode', 'local');
    const deleteConversation = await page.locator('.sh-ai-conversation-item button[aria-label^="Xóa"]').first().boundingBox();
    expect(deleteConversation?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(deleteConversation?.height ?? 0).toBeGreaterThanOrEqual(44);

    await page.locator('#ai-prompt').fill('Explain a database index briefly.');
    await page.locator('[data-ai-composer] button[type="submit"]').click();
    await expect(page.locator('[data-ai-message-list]')).toContainText('Phản hồi AI giả lập cho kiểm thử.');
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(2);
    const englishButton = page.locator('.sh-language-switcher:visible button[data-sh-language="en"]');
    await englishButton.click();
    await expect(englishButton).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sh-language-switcher:visible')).toContainText('Account, course and AI content remain unchanged and are not sent to a translation service.');
    await expect(page.locator('[data-ai-message-list]')).toContainText('Explain a database index briefly.');
    expect(translationRequests).toEqual([]);

    const prompt = `__mock_429__${Date.now()}`;
    await page.locator('#ai-prompt').fill(prompt);
    await page.locator('[data-ai-composer] button[type="submit"]').click();
    await expect(page.locator('[data-ai-feedback]')).toContainText(/giới hạn|rate[- ]limiting/i);
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(3);
    await page.locator('[data-ai-retry-form] button[type="submit"]').click();
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(4);
    await expect(page.locator('[data-ai-message-list]')).toContainText('Phản hồi AI giả lập cho kiểm thử.');

    await page.reload();
    await expect(page.locator('[data-ai-message-list]')).toContainText(prompt);
    await expect(page.locator('[data-ai-message-list] [data-message-id]')).toHaveCount(4);
  });

  test('keeps connection testing admin-only and never returns secrets', async ({ page, browser, request }) => {
    test.skip(!mockEnabled, 'Requires test-runner.js and its isolated mock AI provider.');
    await createLearner(page, request);
    await page.goto('/ai/workspace');
    await expect(page).toHaveURL('http://studyhub.app.local:3102/ai/workspace');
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
      db.prepare(`INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id,email_verified_at)
        VALUES(?,?,?, ?, ?, CURRENT_TIMESTAMP)`)
        .run(adminEmail, bcrypt.hashSync('studyhub-ai-admin-pass', 4), 'AI Test Admin', roleId, tierId);
    } finally { db.close(); }

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto('http://studyhub.local:3102/login');
    await adminPage.locator('#login-email').fill(adminEmail);
    await adminPage.locator('#login-password').fill('studyhub-ai-admin-pass');
    await adminPage.locator('form[action="/login"] button[type="submit"]').click();
    await expect(adminPage).toHaveURL(/\/$/);
    await adminPage.goto('http://studyhub.app.local:3102/ai/workspace');
    await expect(adminPage).toHaveURL('http://studyhub.app.local:3102/ai/workspace');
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
