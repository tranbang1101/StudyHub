const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { test, expect } = require('@playwright/test');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');
const password = 'studyhub-language-controls-secure-pass';
let createdIds = [];

function withDb(callback) {
  const db = new Database(dbPath);
  try { callback(db); } finally { db.close(); }
}

function createAccount(role, name) {
  let account;
  withDb((db) => {
    const roleId = db.prepare('SELECT id FROM roles WHERE code=?').get(role).id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    const email = `language-${role}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
    const id = Number(db.prepare('INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id,email_verified_at) VALUES(?,?,?,?,?,CURRENT_TIMESTAMP)')
      .run(email, bcrypt.hashSync(password, 4), name, roleId, tierId).lastInsertRowid);
    db.prepare('INSERT INTO user_profiles(user_id) VALUES(?)').run(id);
    account = { email, id };
  });
  createdIds.push(account.id);
  return account;
}

function cleanup() {
  if (!createdIds.length) return;
  withDb((db) => {
    const placeholders = createdIds.map(() => '?').join(',');
    db.prepare(`DELETE FROM users WHERE id IN (${placeholders})`).run(...createdIds);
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

async function expectLocalSwitcher(page) {
  const switcher = page.locator('.sh-language-switcher:visible');
  await expect(switcher).toHaveCount(1);
  await expect(switcher).toHaveAttribute('data-translation-mode', 'local');
  const english = switcher.locator('button[data-sh-language="en"]');
  await expect(english).toBeVisible();
  await expect(english).toHaveAttribute('aria-disabled', 'false');
  await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
  await expect(page.locator('script[src^="https://cdn.gtranslate.net/"]')).toHaveCount(0);
  await english.click();
  await expect(english).toHaveAttribute('aria-pressed', 'true');
  await expect(switcher).toContainText('Account, course and AI content remain unchanged and are not sent to a translation service.');
}

async function expectMarkedInterfaceCopyTranslated(page, route) {
  const untranslated = await page.evaluate(() => [...document.querySelectorAll('[data-sh-i18n-static], [data-sh-i18n-key]')]
    .filter((element) => !element.closest('[translate="no"], .notranslate, [data-user-content], [data-ai-message], .sh-ai-message, .sh-lesson-content, .sh-material-preview'))
    .filter((element) => !element.querySelector('[data-sh-i18n-static], [data-sh-i18n-key]'))
    .map((element) => ({ key: element.dataset.shI18nKey || 'static', text: element.textContent.trim() }))
    .filter((item) => /[\u00c0-\u024f\u1e00-\u1eff]/i.test(item.text)));
  expect(untranslated, `${route} has marked interface copy left in Vietnamese: ${JSON.stringify(untranslated)}`).toEqual([]);
}

test.describe('Site-wide language controls and privacy boundaries', () => {
  test.afterEach(() => cleanup());

  test('translates public, auth and dynamic Portal interface labels locally', async ({ page }) => {
    await page.goto('/');
    const publicSwitcher = page.locator('.sh-language-switcher:visible');
    await expect(publicSwitcher).toHaveCount(1);
    await expectLocalSwitcher(page);
    await expect(page.locator('.sh-nav-desktop')).toContainText('Home');
    await expect(page.locator('#home-title')).toContainText('Choose the right thing to learn.');
    await expect(page.locator('#home-title')).toContainText('Build lasting progress.');
    await expectMarkedInterfaceCopyTranslated(page, '/');
    const samplePrompt = page.locator('.sh-ai-preview .sh-ai-bubble');
    const sampleReply = page.locator('.sh-ai-preview .sh-ai-reply p');
    const promptText = await samplePrompt.textContent();
    const replyText = await sampleReply.textContent();
    await expect(samplePrompt).toHaveAttribute('translate', 'no');
    await expect(sampleReply).toHaveAttribute('translate', 'no');
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('#home-title')).toContainText('Chọn đúng điều cần học.');
    await expect(samplePrompt).toHaveText(promptText);
    await expect(sampleReply).toHaveText(replyText);
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
    await expect(samplePrompt).toHaveText(promptText);
    await expect(sampleReply).toHaveText(replyText);
    await page.reload();
    await expect(page.locator('#home-title')).toContainText('Choose the right thing to learn.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('#home-title')).toContainText('Chọn đúng điều cần học.');

    await page.goto('/courses');
    await expectLocalSwitcher(page);
    await expect(page.locator('.sh-course-discovery-intro h1')).toHaveText('Explore courses');
    await expectMarkedInterfaceCopyTranslated(page, '/courses');
    const publicCourseTitle = await page.evaluate(() => document.querySelector('.sh-course-card h3')?.textContent ?? null);
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('.sh-course-discovery-intro h1')).toHaveText('Khám phá khóa học');
    await expect.poll(() => page.evaluate(() => document.querySelector('.sh-course-card h3')?.textContent ?? null)).toBe(publicCourseTitle);

    await page.goto('/lecturers');
    await expect(page.locator('.sh-language-switcher:visible')).toHaveAttribute('data-translation-mode', 'local');
    await expect(page.locator('.sh-lecturer-intro h1')).toHaveText('Khám phá giảng viên');
    const lecturerName = await page.evaluate(() => document.querySelector('.sh-lecturer-card h2')?.textContent ?? null);
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
    await expect(page.locator('.sh-lecturer-intro h1')).toHaveText('Explore instructors');
    await expectMarkedInterfaceCopyTranslated(page, '/lecturers');
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('.sh-lecturer-intro h1')).toHaveText('Khám phá giảng viên');
    await expect.poll(() => page.evaluate(() => document.querySelector('.sh-lecturer-card h2')?.textContent ?? null)).toBe(lecturerName);

    await page.goto('/about');
    await expectLocalSwitcher(page);
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
    await expect(page.locator('.sh-inner-hero h1')).toContainText('Connect knowledge,');
    await expect(page.locator('.sh-about-intro .sh-body').first()).toContainText('StudyHub is an online learning ecosystem');
    await expectMarkedInterfaceCopyTranslated(page, '/about');
    await page.goto('/ai');
    await expectLocalSwitcher(page);
    await expect(page.locator('.sh-inner-hero h1')).toContainText('An assistant to');
    await expectMarkedInterfaceCopyTranslated(page, '/ai');
    const publicAiPrompt = page.locator('.sh-ai-bubble');
    const publicAiReply = page.locator('.sh-ai-reply p');
    await expect(publicAiPrompt).toHaveAttribute('translate', 'no');
    await expect(publicAiReply).toHaveAttribute('translate', 'no');
    const publicAiText = await publicAiPrompt.textContent();
    const publicAiReplyText = await publicAiReply.textContent();
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
    await expect(publicAiPrompt).toHaveText(publicAiText);
    await expect(publicAiReply).toHaveText(publicAiReplyText);

    await page.goto('/login');
    await expectLocalSwitcher(page);
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-title')).toHaveText('Sign in');
    await expect(page.locator('.sh-auth-card > .sh-body-sm')).toHaveText('Continue your learning journey.');
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('#login-title')).toHaveText('Đăng nhập');
    await expect(page.locator('.sh-auth-card > .sh-body-sm')).toHaveText('Tiếp tục hành trình học tập của bạn.');
    await page.goto('/register');
    await expectLocalSwitcher(page);
    await expect(page.locator('#register-title')).toHaveText('Create a StudyHub account');
    await expect(page.locator('#register-password-hint')).toHaveText('12 to 72 characters.');
    await page.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
    await expect(page.locator('#register-title')).toHaveText('Tạo tài khoản StudyHub');
    await expect(page.locator('.sh-auth-card > .sh-body-sm')).toHaveText('Tạo tài khoản Learner để bắt đầu hành trình học tập.');
    await expect(page.locator('#register-password-hint')).toHaveText('Từ 12 đến 72 ký tự.');
    await expect(page.locator('.sh-auth-switch')).toContainText('Đã có tài khoản?');
  });

  test('translates navigation locally for signed-in roles and leaves account data untouched', async ({ page, browser }) => {
    const accounts = [
      { ...createAccount('learner', 'Language Learner'), name: 'Language Learner', routes: ['/portal', '/portal/courses', '/portal/courses/hoc-tap-chu-dong', '/portal/courses/hoc-tap-chu-dong/assessment', '/portal/library', '/portal/groups', '/portal/notifications', '/profile', '/ai/workspace'] },
      { ...createAccount('lecturer', 'Language Lecturer'), name: 'Language Lecturer', routes: ['/lecturer', '/lecturer/courses', '/lecturer/courses/new', '/lecturer/notifications'] },
      { ...createAccount('admin', 'Language Admin'), name: 'Language Admin', routes: ['/admin', '/admin/users', '/admin/lecturer-requests', '/admin/courses', '/admin/settings', '/admin/audit'] }
    ];

    for (const account of accounts) {
      const roleContext = await browser.newContext({ viewport: page.viewportSize() });
      const rolePage = await roleContext.newPage();
      try {
        await login(rolePage, account.email);
        await rolePage.goto('/');
        await expectLocalSwitcher(rolePage);
        await expect(rolePage.locator('.sh-nav-desktop')).toContainText('Home');
        await expect(rolePage.locator('.sh-header-actions')).toContainText(account.name);

        for (const route of account.routes) {
          await rolePage.goto(route);
          await expectLocalSwitcher(rolePage);
          await expectMarkedInterfaceCopyTranslated(rolePage, route);
          if (route === '/portal') {
            const coursesLink = rolePage.locator('.sh-portal-nav [data-sh-i18n-key="learner.courses"]');
            await expect(coursesLink).toHaveText('Courses');
            await expect(rolePage.locator('.sh-dashboard-welcome p')).toHaveText('Continue your courses or explore available content.');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(coursesLink).toHaveText('Khóa học');
            await expect(rolePage.locator('.sh-dashboard-welcome p')).toHaveText('Tiếp tục khóa học của bạn hoặc khám phá nội dung đang mở.');
            await expect(rolePage.locator('.sh-dashboard-welcome h1')).toContainText('Chào Language');
            await expect(rolePage.locator('.sh-portal-account a span')).toHaveText('Language Learner');
          } else if (route === '/portal/courses') {
            await expect(rolePage.getByRole('heading', { name: 'Courses', exact: true })).toBeVisible();
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(rolePage.getByRole('heading', { name: 'Khóa học', exact: true })).toBeVisible();
            await expect(rolePage.locator('.sh-portal-account a span')).toHaveText('Language Learner');
          } else if (route === '/profile') {
            await expect(rolePage.getByRole('heading', { name: 'Your information' })).toBeVisible();
            await rolePage.locator('#profile-bio').fill('Private profile text must stay unchanged');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(rolePage.getByRole('heading', { name: 'Thông tin của bạn' })).toBeVisible();
            await expect(rolePage.locator('#profile-bio')).toHaveValue('Private profile text must stay unchanged');
            await expect(rolePage.locator('#profile-bio-hint')).toHaveText('Tối đa 500 ký tự.');
          } else if (route === '/ai/workspace') {
            await expect(rolePage.getByRole('heading', { name: 'AI Workspace', exact: true })).toBeVisible();
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(rolePage.getByRole('heading', { name: 'Không gian AI', exact: true })).toBeVisible();
            await expect(rolePage.locator('.sh-ai-empty')).toContainText('Tạo một cuộc trò chuyện riêng để bắt đầu đặt câu hỏi.');
          } else if (route === '/lecturer') {
            const overviewLink = rolePage.locator('.sh-portal-nav [data-sh-i18n-key="lecturer.overview"]');
            await expect(rolePage.locator('.sh-portal-welcome p')).toHaveText('Create and organize your courses, lessons and learning materials.');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(overviewLink).toHaveText('Tổng quan');
            await expect(rolePage.locator('.sh-portal-welcome p')).toHaveText('Tạo và sắp xếp các khóa học, bài học và tài liệu học tập của bạn.');
            await expect(rolePage.locator('.sh-portal-welcome h1')).toContainText('Chào mừng, Language Lecturer');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
            await expect(overviewLink).toHaveText('Overview');
            await rolePage.goto('/lecturer/courses/new');
            await expectLocalSwitcher(rolePage);
            await expect(rolePage.getByRole('heading', { name: 'Create a course' })).toBeVisible();
            await expect(rolePage.getByRole('button', { name: 'Create draft' })).toBeVisible();
          } else if (route === '/admin') {
            const overviewLink = rolePage.locator('.sh-portal-nav [data-sh-i18n-key="admin.overview"]');
            await expect(rolePage.locator('.sh-portal-welcome p')).toHaveText('Review accounts, course visibility, system settings and administrative activity.');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(overviewLink).toHaveText('Tổng quan');
            await expect(rolePage.locator('.sh-portal-welcome h1')).toHaveText('Tổng quan nền tảng');
            await expect(rolePage.locator('.sh-portal-welcome p')).toHaveText('Xem xét tài khoản, khả năng hiển thị khóa học, cài đặt hệ thống và hoạt động quản trị.');
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
            await expect(overviewLink).toHaveText('Overview');
            await rolePage.goto('/admin/courses');
            await expectLocalSwitcher(rolePage);
            await expect(rolePage.locator('.sh-admin-table thead')).toContainText('Courses');
            await expect(rolePage.locator('.sh-admin-table thead')).toContainText('Instructor');
            const adminCourseTitle = await rolePage.locator('.sh-admin-table tbody tr:first-child strong').textContent();
            await rolePage.locator('.sh-language-switcher:visible button[data-sh-language="vi"]').click();
            await expect(rolePage.locator('.sh-admin-table thead')).toContainText('Khóa học');
            await expect(rolePage.locator('.sh-admin-table tbody tr:first-child strong')).toHaveText(adminCourseTitle);
          }
        }
      } finally {
        await roleContext.close();
      }
    }
  });
});
