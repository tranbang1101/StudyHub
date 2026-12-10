const { test, expect } = require('@playwright/test');

async function createLearner(page) {
  await page.goto('/register');
  await page.locator('#register-full-name').fill('AI Workspace Learner');
  await page.getByLabel('Email').fill(`ai-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`);
  await page.locator('#register-password').fill('studyhub-ai-secure-pass');
  await page.locator('#register-confirm-password').fill('studyhub-ai-secure-pass');
  await page.locator('button[type="submit"]').last().click();
  await expect(page).toHaveURL(/\/profile$/);
}

test.describe('Phase 7 AI Workspace', () => {
  test('creates a private conversation and keeps sending disabled without provider configuration', async ({ page }) => {
    await createLearner(page);
    await page.goto('/ai/workspace');
    await expect(page.getByRole('heading', { name: 'Workspace' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Configure AI_PROVIDER=openai-compatible');
    await page.getByRole('button', { name: /New conversation/ }).click();
    await expect(page).toHaveURL(/\/ai\/workspace\/conversations\/\d+$/);
    await expect(page.locator('.sh-ai-chat-heading')).toBeVisible();
    await expect(page.locator('#ai-prompt')).toBeDisabled();
    await expect(page.getByRole('button', { name: /Send message/ })).toBeDisabled();
    await expect(page.getByText('Conversations are private to your account.')).toBeVisible();
  });

  test('requires authentication for workspace access', async ({ page }) => {
    const response = await page.goto('/ai/workspace');
    expect(response.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
