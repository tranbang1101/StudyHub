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
    db.prepare(`DELETE FROM lecturer_invitations WHERE invited_by IN (${placeholders}) OR accepted_user_id IN (${placeholders})`).run(...ids, ...ids);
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
  await expect(page).toHaveURL(/\/$/);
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
    await expect(page.getByRole('dialog')).toContainText('Vai trò tài khoản sẽ được đổi sang Lecturer.');
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận phê duyệt' }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/lecturer-requests/${requestId}\\?saved=approved`));
    await expect(page.locator('.sh-alert[role="status"]')).toContainText('Đã phê duyệt');
    await page.goto('/admin/lecturer-requests?status=approved');
    await expect(page.getByText(learner.email)).toBeVisible();
    const role = await page.request.get(`/health`);
    expect(role.ok()).toBeTruthy();
    withDb((db) => {
      expect(db.prepare('SELECT r.code FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?').get(learner.id).code).toBe('lecturer');
    });
  });

  test('stores the submitted application snapshot and shows it to the reviewer', async ({ page }) => {
    const learner = makeAccount('learner', 'Application Candidate');
    const admin = makeAccount('admin', 'Application Reviewer');
    await login(page, learner.email);
    await page.goto('/lecturers#become-lecturer');
    const applicationForm = page.locator('.sh-lecturer-application-form');
    await applicationForm.locator('[name="expertise"]').fill('Frontend engineering');
    await applicationForm.locator('[name="shortBio"]').fill('I teach practical web development.');
    await applicationForm.locator('[name="educationLevel"]').fill('Bachelor in computer science');
    await applicationForm.locator('[name="experienceSummary"]').fill('Six years building and teaching web applications.');
    await applicationForm.locator('[name="portfolioUrl"]').fill('https://example.test/portfolio');
    await applicationForm.locator('[name="cvUrl"]').fill('https://example.test/cv.pdf');
    await applicationForm.locator('[name="certificatesUrl"]').fill('https://example.test/certificates');
    await applicationForm.locator('[name="proposedCourse"]').fill('A project-based course on accessible web interfaces.');
    await page.getByRole('button', { name: 'Gửi hồ sơ giảng viên' }).click();
    await expect(page).toHaveURL(/upgradeRequested=1/);
    let requestId;
    withDb((db) => {
      const saved = db.prepare('SELECT id,expertise,short_bio,education_level,experience_summary,portfolio_url,cv_url,certificates_url,proposed_course FROM lecturer_upgrade_requests WHERE user_id=?').get(learner.id);
      expect(saved).toMatchObject({ expertise: 'Frontend engineering', short_bio: 'I teach practical web development.', education_level: 'Bachelor in computer science', experience_summary: 'Six years building and teaching web applications.', portfolio_url: 'https://example.test/portfolio', cv_url: 'https://example.test/cv.pdf', certificates_url: 'https://example.test/certificates', proposed_course: 'A project-based course on accessible web interfaces.' });
      requestId = saved.id;
    });
    const adminContext = await page.context().browser().newContext();
    const adminPage = await adminContext.newPage();
    await login(adminPage, admin.email);
    await adminPage.goto(`/admin/lecturer-requests/${requestId}`);
    await expect(adminPage.getByText('Hồ sơ đã gửi (bản chụp)')).toBeVisible();
    await expect(adminPage.getByText('Frontend engineering')).toBeVisible();
    await expect(adminPage.getByText('A project-based course on accessible web interfaces.')).toBeVisible();
    await adminContext.close();
  });

  test('lets Admin create a one-time invite link and the invited person set a Lecturer password', async ({ page }) => {
    const admin = makeAccount('admin', 'Direct Invite Admin');
    const inviteEmail = `trusted-${Date.now()}@example.test`;
    await login(page, admin.email);
    await page.goto('/admin/users');
    const userTable = page.getByRole('region', { name: 'Tài khoản người dùng. Cuộn ngang để xem thêm cột.' });
    await expect(userTable).toHaveAttribute('tabindex', '0');
    await userTable.focus();
    await expect(userTable).toBeFocused();
    await expect(page.locator('.sh-portal-nav a[aria-current="page"]')).toHaveText('Người dùng');
    await expect(page.locator('.sh-admin-access-form label[for^="role-"]').first()).toContainText('Vai trò của');
    const inviteForm = page.locator('form[action="/admin/users/lecturer-invitations"]');
    await inviteForm.locator('[name="fullName"]').fill('Trusted Guest Lecturer');
    await inviteForm.locator('[name="email"]').fill(inviteEmail);
    await inviteForm.getByRole('button', { name: 'Tạo lời mời' }).click();
    await expect(page.getByRole('heading', { name: 'Đã tạo liên kết lời mời' })).toBeVisible();
    const inviteUrl = await page.locator('#lecturer-invite-url').inputValue();
    const invitedContext = await page.context().browser().newContext();
    const invitedPage = await invitedContext.newPage();
    await invitedPage.goto(inviteUrl);
    await expect(invitedPage.getByRole('heading', { name: 'Tạo tài khoản giảng viên' })).toBeVisible();
    await invitedPage.locator('#invite-password').fill('trusted-lecturer-password');
    await invitedPage.locator('#invite-confirm-password').fill('trusted-lecturer-password');
    await invitedPage.getByRole('button', { name: 'Chấp nhận lời mời' }).click();
    await expect(invitedPage).toHaveURL(/\/lecturer$/);
    await expect(invitedPage.getByRole('heading', { name: /Trusted Guest Lecturer/ })).toBeVisible();
    withDb((db) => {
      const account = db.prepare('SELECT u.id,r.code AS role_code,i.accepted_at FROM users u JOIN roles r ON r.id=u.role_id JOIN lecturer_invitations i ON i.accepted_user_id=u.id WHERE u.email=?').get(inviteEmail);
      expect(account.role_code).toBe('lecturer');
      expect(account.accepted_at).not.toBeNull();
      createdIds.push(account.id);
    });
    await invitedContext.close();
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
