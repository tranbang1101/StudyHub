const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');
const { getAccessibilityIssues } = require('./accessibility-helper');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');
const testPassword = 'studyhub-lecturer-e2e-password';

function createAccount(roleCode, label) {
  const db = new Database(dbPath);
  try {
    const roleId = db.prepare('SELECT id FROM roles WHERE code = ?').get(roleCode).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    const email = `${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id, email_verified_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(email, bcrypt.hashSync(testPassword, 4), `${label} E2E`, roleId, tierId);
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(result.lastInsertRowid);
    return { id: Number(result.lastInsertRowid), email };
  } finally {
    db.close();
  }
}

function enrollLearner(userId, courseId) {
  const db = new Database(dbPath);
  try {
    db.prepare('INSERT INTO course_enrollments (user_id, course_id) VALUES (?, ?)').run(userId, courseId);
  } finally {
    db.close();
  }
}

async function login(page, email) {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(testPassword);
  await page.locator('form[action="/login"] button[type="submit"]').click();
  await expect(page).toHaveURL(/\/$/);
}

test.describe('Phase 5 Lecturer Portal', () => {
  test('keeps lecturer workspace screens within the target viewport', async ({ page }) => {
    const lecturer = createAccount('lecturer', 'lecturer-layout');
    await login(page, lecturer.email);
    for (const route of ['/lecturer', '/lecturer/courses', '/lecturer/courses/new', '/lecturer/notifications']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const issues = await getAccessibilityIssues(page);
      expect(issues.unnamedControls, `${route} has unlabeled controls`).toEqual([]);
      expect(issues.imagesWithoutAlt, `${route} has images without an alt attribute`).toEqual([]);
    }
  });

  test('creates and publishes an owned course with lessons, resource links and a learner roster', async ({ page }) => {
    const lecturer = createAccount('lecturer', 'lecturer');
    const learner = createAccount('learner', 'learner');
    await login(page, lecturer.email);
    await page.goto('/lecturer');
    await page.locator('[data-sh-language="en"]:visible').first().click();
    await expect(page.getByRole('heading', { name: 'My courses' })).toBeVisible();
    await page.getByRole('link', { name: 'Create a course' }).first().click();
    await page.locator('input[name="title"]').fill(`Course ${Date.now()}`);
    await page.locator('textarea[name="description"]').fill('A lecturer-managed course for the portal flow.');
    await page.getByRole('button', { name: 'Create draft' }).click();
    await expect(page).toHaveURL(/\/lecturer\/courses\/\d+\?created=1$/);
    const courseId = Number(new URL(page.url()).pathname.split('/').pop());

    const questionForm = page.locator(`form[action="/lecturer/courses/${courseId}/assessment-questions"]`);
    await questionForm.locator('textarea[name="prompt"]').fill('What makes a study goal useful?');
    await questionForm.locator('input[name="optionA"]').fill('It is specific and achievable');
    await questionForm.locator('input[name="optionB"]').fill('It is unrelated to the learner');
    await questionForm.locator('input[name="optionC"]').fill('It cannot be measured');
    await questionForm.locator('input[name="optionD"]').fill('It is chosen randomly');
    await questionForm.locator('select[name="correctOption"]').selectOption('a');
    await questionForm.locator('input[name="topic"]').fill('goal setting');
    await questionForm.getByRole('button', { name: 'Add question' }).click();
    await expect(page.getByText('What makes a study goal useful?')).toBeVisible();

    await page.locator('form[action$="/modules"]').first().locator('input[name="title"]').fill('Learning foundations');
    await page.getByRole('button', { name: 'Add module' }).click();
    const moduleCard = page.locator('.sh-module-card').first();
    await moduleCard.locator('input[name="title"]').fill('Plan a study session');
    await moduleCard.locator('input[name="summary"]').fill('Set one practical goal.');
    await moduleCard.locator('textarea[name="content"]').fill('Write one goal and a next step.');
    await moduleCard.locator('input[name="videoUrl"]').fill('https://video.example.test/lesson');
    await moduleCard.getByRole('button', { name: 'Add lesson' }).click();

    const materialForm = page.locator(`form[action="/lecturer/courses/${courseId}/materials"]`);
    await materialForm.locator('input[name="title"]').fill('Session worksheet');
    await materialForm.locator('input[name="fileLabel"]').fill('session-worksheet.pdf');
    await materialForm.locator('input[name="resourceUrl"]').fill('https://resources.example.test/session-worksheet.pdf');
    await materialForm.getByRole('button', { name: 'Add material' }).click();
    await expect(page.getByText('Resource link available')).toBeVisible();
    await page.getByRole('button', { name: 'Publish course' }).click();
    await expect(page.getByText('Published', { exact: true }).first()).toBeVisible();
    enrollLearner(learner.id, courseId);
    await page.reload();
    await expect(page.getByRole('heading', { name: /Enrolled learners/ })).toContainText('(1)');
    await expect(page.getByText('learner E2E')).toBeVisible();
    await expect(page.getByText('0 lessons complete')).toBeVisible();
    const courseSlug = await page.locator('code').innerText();
    const learnerContext = await page.context().browser().newContext();
    const learnerPage = await learnerContext.newPage();
    await login(learnerPage, learner.email);
    await learnerPage.goto(`/portal/courses/${courseSlug}`);
    await learnerPage.locator('[data-sh-language="en"]:visible').first().click();
    await expect(learnerPage.getByRole('link', { name: 'Open resource' })).toHaveAttribute('href', 'https://resources.example.test/session-worksheet.pdf');
    await learnerPage.getByRole('link', { name: 'Plan a study session' }).click();
    await expect(learnerPage.getByRole('link', { name: 'Open lesson video' })).toHaveAttribute('href', 'https://video.example.test/lesson');
    await learnerContext.close();
  });

  test('blocks learners from lecturer routes and requires authentication', async ({ page }) => {
    const response = await page.goto('/lecturer');
    expect(response.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
    const learner = createAccount('learner', 'learner');
    await login(page, learner.email);
    await page.goto('/auth/portal?next=%2Fportal');
    await expect(page).toHaveURL('http://studyhub.app.local:3102/portal');
    const denied = await page.goto('http://studyhub.app.local:3102/lecturer');
    expect(denied.status()).toBe(403);
  });
});

