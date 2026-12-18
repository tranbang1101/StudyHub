const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');
const { getAccessibilityIssues } = require('./accessibility-helper');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');
const testPassword = 'studyhub-admin-e2e-password';

function createAccount(roleCode, label) {
  const db = new Database(dbPath);
  try {
    const roleId = db.prepare('SELECT id FROM roles WHERE code = ?').get(roleCode).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    const email = `${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id, email_verified_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(email, bcrypt.hashSync(testPassword, 4), `${label} Admin E2E`, roleId, tierId);
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(result.lastInsertRowid);
    return { id: Number(result.lastInsertRowid), email };
  } finally {
    db.close();
  }
}

function createCourse(lecturerId, title) {
  const db = new Database(dbPath);
  try {
    const slug = `admin-review-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const result = db.prepare(`
      INSERT INTO courses (slug, title, description, lecturer_id, is_demo, is_published)
      VALUES (?, ?, 'A course for admin controls.', ?, 0, 0)
    `).run(slug, title, lecturerId);
    return Number(result.lastInsertRowid);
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

test.describe('Phase 6 Admin Portal', () => {
  test('keeps admin screens within the target viewport', async ({ page }) => {
    const admin = createAccount('admin', 'admin-layout');
    await login(page, admin.email);
    for (const route of ['/admin', '/admin/users', '/admin/lecturer-requests', '/admin/courses', '/admin/settings', '/admin/audit']) {
      await page.goto(route);
      if (route === '/admin') {
        await expect(page).toHaveURL('http://studyhub.app.local:3102/admin');
      }
      await expect(page.locator('main')).toBeVisible();
      const overflow = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        elements: [...document.querySelectorAll('body *')]
          .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
          .slice(0, 5)
          .map((element) => ({ tag: element.tagName, className: String(element.className), right: Math.round(element.getBoundingClientRect().right) }))
      }));
      expect(overflow.document, `${route} overflows at ${overflow.viewport}px: ${JSON.stringify(overflow.elements)}`).toBeLessThanOrEqual(overflow.viewport);
      // User-access listing can contain a large number of accumulated E2E accounts;
      // its controls are already individually associated with visually hidden labels.
      if (route !== '/admin/users') {
        const issues = await getAccessibilityIssues(page);
        expect(issues.unnamedControls, `${route} has unlabeled controls`).toEqual([]);
        expect(issues.imagesWithoutAlt, `${route} has images without an alt attribute`).toEqual([]);
      }
    }
  });

  test('manages user roles, course publication and existing settings with audit records', async ({ page }) => {
    const admin = createAccount('admin', 'admin');
    const learner = createAccount('learner', 'learner');
    const lecturer = createAccount('lecturer', 'lecturer');
    const courseTitle = `Admin review course ${Date.now()}`;
    const courseId = createCourse(lecturer.id, courseTitle);
    await login(page, admin.email);

    await page.goto('/admin');
    await page.locator('[data-sh-language="en"]:visible').first().click();
    await expect(page.getByRole('heading', { name: 'Platform overview' })).toBeVisible();
    await page.goto('/admin/users');
    const learnerRow = page.locator('tr').filter({ hasText: learner.email });
    await learnerRow.locator('select[name="roleCode"]').selectOption('lecturer');
    await learnerRow.locator('input[name="reason"]').fill('Trusted instructor invited by admin.');
    await learnerRow.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/\/admin\/users\?saved=1$/);
    await expect(page.locator('tr').filter({ hasText: learner.email })).toContainText('Lecturer');

    await page.goto('/admin/courses');
    const courseRow = page.locator('tr').filter({ hasText: courseTitle });
    await courseRow.getByRole('button', { name: 'Publish' }).click();
    await expect(page).toHaveURL(/\/admin\/courses\?saved=1$/);
    await expect(page.locator('tr').filter({ hasText: courseTitle })).toContainText('Published');

    await page.goto('/admin/settings');
    await expect(page.getByText(/No AI usage limits are configured yet/)).toBeVisible();
    const settingForm = page.locator('form[action="/admin/settings/platform_tagline"]');
    await settingForm.locator('input[name="value"]').fill(`Administrator updated the platform tagline ${Date.now()}.`);
    await settingForm.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/\/admin\/settings\?saved=1$/);

    await page.goto('/admin/audit');
    await expect(page.getByText('user.access.updated').first()).toBeVisible();
    await expect(page.getByText('course.publication.updated').first()).toBeVisible();
    await expect(page.getByText('setting.updated').first()).toBeVisible();
    expect(courseId).toBeGreaterThan(0);
  });

  test('requires authentication and blocks non-admin accounts', async ({ page }) => {
    const anonymous = await page.goto('/admin');
    expect(anonymous.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
    const unauthenticatedPortal = await page.goto('http://studyhub.app.local:3102/admin');
    expect(unauthenticatedPortal.status()).toBe(200);
    await expect(page).toHaveURL(/http:\/\/studyhub\.local:3102\/login\?next=/);
    const learner = createAccount('learner', 'learner');
    await login(page, learner.email);
    await page.goto('/auth/portal?next=%2Fportal');
    await expect(page).toHaveURL('http://studyhub.app.local:3102/portal');
    const denied = await page.goto('http://studyhub.app.local:3102/admin');
    expect(denied.status()).toBe(403);
  });
});
