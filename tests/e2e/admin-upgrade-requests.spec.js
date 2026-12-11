const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');

const dbPath = path.resolve(__dirname, '../../data/studyhub.e2e.db');
const password = 'studyhub-upgrade-admin-test-password';
let createdIds = [];
function withDb(callback) { const db = new Database(dbPath); try { callback(db); } finally { db.close(); } }
function makeAccount(role, name) {
  let id; let email;
  withDb((db) => {
    const roleId = db.prepare('SELECT id FROM roles WHERE code=?').get(role).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    const label = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    email = `upgrade-${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    id = Number(db.prepare('INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id) VALUES(?,?,?,?,?)')
      .run(email, bcrypt.hashSync(password, 4), name, roleId, tierId).lastInsertRowid);
    db.prepare('INSERT INTO user_profiles(user_id) VALUES(?)').run(id);
  });
  createdIds.push(id);
  return { id, email };
}
function makeRequest(userId) {
  let requestId;
  withDb((db) => { requestId = Number(db.prepare("INSERT INTO lecturer_upgrade_requests(user_id,status) VALUES(?,'pending')").run(userId).lastInsertRowid); });
  return requestId;
}
function cleanup() {
  if (!createdIds.length) return;
  withDb((db) => {
    const ids = [...createdIds];
    const placeholders = ids.map(() => '?').join(',');
    db.prepare(`DELETE FROM lecturer_upgrade_requests WHERE user_id IN (${placeholders})`).run(...ids);
    db.prepare(`DELETE FROM users WHERE id IN (${placeholders})`).run(...ids);
  });
  createdIds = [];
}
async function login(page, email) {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('form[action="/login"] button[type="submit"]').click();
  await expect(page).toHaveURL(/\/profile$/);
}

test.describe('Admin lecturer upgrade approvals', () => {
  test.beforeEach(() => { cleanup(); });
  test.afterEach(() => { cleanup(); });

  test('searches and filters requests, then confirms approval and updates the role', async ({ page }) => {
    const admin = makeAccount('admin', 'Review Admin');
    const learner = makeAccount('learner', 'Upgrade Candidate');
    const requestId = makeRequest(learner.id);
    await login(page, admin.email);
    await page.goto('/admin/lecturer-requests?status=pending');
    await expect(page.getByRole('heading', { name: 'Quản lý yêu cầu giảng viên' })).toBeVisible();
    await expect(page.getByText(learner.email)).toBeVisible();
    await page.locator('input[name="q"]').fill(learner.email);
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();
    await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(learner.email)}`));
    await expect(page.getByText(learner.email)).toBeVisible();
    await page.getByRole('link', { name: 'Xem chi tiết' }).click();
    await expect(page.getByText('Chờ xử lý')).toBeVisible();
    await page.getByRole('button', { name: 'Phê duyệt' }).click();
    await expect(page.getByRole('dialog', { name: 'Xác nhận phê duyệt' })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận phê duyệt' }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/lecturer-requests/${requestId}\\?saved=approved`));
    await expect(page.getByRole('status')).toContainText('Đã phê duyệt');
    await page.goto('/admin/lecturer-requests?status=approved');
    await expect(page.getByText(learner.email)).toBeVisible();
    const role = await page.request.get(`/health`);
    expect(role.ok()).toBeTruthy();
    withDb((db) => {
      expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(learner.id).code).toBe('lecturer');
    });
  });

  test('requires a rejection reason and keeps the user a Learner', async ({ page }) => {
    const admin = makeAccount('admin', 'Reject Admin');
    const learner = makeAccount('learner', 'Reject Candidate');
    const requestId = makeRequest(learner.id);
    await login(page, admin.email);
    await page.goto(`/admin/lecturer-requests/${requestId}`);
    await page.getByRole('button', { name: 'Từ chối' }).click();
    await page.locator('#rejection-reason').fill('Please include relevant teaching experience.');
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận từ chối' }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/lecturer-requests/${requestId}\\?saved=rejected`));
    await expect(page.getByText('Please include relevant teaching experience.')).toBeVisible();
    withDb((db) => {
      const result = db.prepare(`SELECT req.status, req.rejection_reason, role.code AS role_code FROM lecturer_upgrade_requests req JOIN users u ON u.id=req.user_id JOIN roles role ON role.id=u.role_id WHERE req.id=?`).get(requestId);
      expect(result).toMatchObject({ status: 'rejected', rejection_reason: 'Please include relevant teaching experience.', role_code: 'learner' });
    });
  });

  test('blocks guests and non-admin roles from viewing request records', async ({ page }) => {
    const anonymous = await page.goto('/admin/lecturer-requests');
    expect(anonymous.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
    const learner = makeAccount('learner', 'Blocked Learner');
    await login(page, learner.email);
    const denied = await page.goto('/admin/lecturer-requests');
    expect(denied.status()).toBe(403);
    const lecturer = makeAccount('lecturer', 'Blocked Lecturer');
    const lecturerContext = await page.context().browser().newContext();
    const lecturerPage = await lecturerContext.newPage();
    await login(lecturerPage, lecturer.email);
    const lecturerDenied = await lecturerPage.goto('/admin/lecturer-requests');
    expect(lecturerDenied.status()).toBe(403);
    await lecturerContext.close();
  });
});
