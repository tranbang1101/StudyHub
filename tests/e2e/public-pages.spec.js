const path = require('path');
const Database = require('better-sqlite3');
const { test, expect } = require('@playwright/test');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');
let fixture;

function withDb(callback) {
  const db = new Database(dbPath);
  try { callback(db); } finally { db.close(); }
}

function cleanup() {
  if (!fixture) return;
  withDb((db) => {
    db.prepare('DELETE FROM courses WHERE slug IN (?, ?)').run(fixture.courseSlug, fixture.draftSlug);
    db.prepare('DELETE FROM lecturer_public_profiles WHERE user_id IN (?, ?)').run(fixture.teacherId, fixture.privateTeacherId);
    db.prepare('DELETE FROM users WHERE id IN (?, ?)').run(fixture.teacherId, fixture.privateTeacherId);
  });
  fixture = null;
}

function seed() {
  cleanup();
  fixture = { suffix: `${Date.now()}-${Math.floor(Math.random() * 10000)}` };
  fixture.courseSlug = `web04-course-${fixture.suffix}`;
  fixture.draftSlug = `web04-draft-${fixture.suffix}`;
  withDb((db) => {
    const roleId = db.prepare("SELECT id FROM roles WHERE code='lecturer'").get().id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code='free'").get().id;
    const insertUser = db.prepare('INSERT INTO users(email,password_hash,full_name,role_id,subscription_tier_id,email_verified_at) VALUES(?,?,?,?,?,CURRENT_TIMESTAMP)');
    fixture.teacherId = Number(insertUser.run(`web04-${fixture.suffix}@example.test`, 'test', 'Private account name', roleId, tierId).lastInsertRowid);
    fixture.privateTeacherId = Number(insertUser.run(`web04-private-${fixture.suffix}@example.test`, 'test', 'Private lecturer', roleId, tierId).lastInsertRowid);
    const insertProfile = db.prepare(`INSERT INTO lecturer_public_profiles(user_id,slug,display_name,headline,short_bio,biography,is_public)
      VALUES(?,?,?,?,?,?,?)`);
    insertProfile.run(fixture.teacherId, `profile-${fixture.suffix}`, 'Public Instructor', 'Software educator', 'A public summary.', 'A longer public biography.', 1);
    insertProfile.run(fixture.privateTeacherId, `hidden-${fixture.suffix}`, 'Private Profile', 'Hidden headline', 'Do not expose this.', '', 0);
    const profileId = db.prepare('SELECT id FROM lecturer_public_profiles WHERE user_id=?').get(fixture.teacherId).id;
    db.prepare('INSERT INTO lecturer_expertise(profile_id,name) VALUES(?,?)').run(profileId, 'JavaScript');
    db.prepare('INSERT INTO lecturer_skills(profile_id,name) VALUES(?,?)').run(profileId, 'Node.js');
    const courseId = Number(db.prepare(`INSERT INTO courses(slug,title,description,lecturer_id,is_published) VALUES(?,?,?,?,1)`)
      .run(fixture.courseSlug, 'Public course fixture', 'Public course overview fixture.', fixture.teacherId).lastInsertRowid);
    const draftId = Number(db.prepare(`INSERT INTO courses(slug,title,description,lecturer_id,is_published) VALUES(?,?,?,?,0)`)
      .run(fixture.draftSlug, 'Draft course fixture', 'Private course description.', fixture.teacherId).lastInsertRowid);
    const moduleId = Number(db.prepare('INSERT INTO course_modules(course_id,title,position) VALUES(?,?,1)').run(courseId, 'Getting started').lastInsertRowid);
    db.prepare('INSERT INTO lessons(module_id,title,summary,content,position,is_preview) VALUES(?,?,?,?,1,1)')
      .run(moduleId, 'Preview lesson fixture', 'Preview summary.', 'Public preview content.');
    db.prepare('INSERT INTO lessons(module_id,title,summary,content,position,is_preview) VALUES(?,?,?,?,2,0)')
      .run(moduleId, 'Locked lesson fixture', 'Locked public metadata.', 'Secret locked content.');
    fixture.draftId = draftId;
  });
}

test.describe('WEB-04 Course Detail and WEB-05/06 Lecturer pages', () => {
  test.beforeEach(() => seed());
  test.afterEach(() => cleanup());

  test('shows the redesigned home hero and database-backed public course section', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#home-title')).toBeVisible();
    await expect(page.locator('#home-title')).toHaveText(/Chọn đúng điều cần học\.\s*Vững bước đường dài\./);
    await expect(page.locator('.sh-home-hero-actions a[href="/courses"]')).toBeVisible();
    await expect(page.locator('.sh-home-hero-actions a[href="/about"]')).toBeVisible();
    const sectionOrder = await page.evaluate(() => {
      const main = document.querySelector('#main-content');
      const selectors = [
        '.sh-home-hero',
        '.sh-public-proof',
        '#khoa-hoc',
        '#kham-pha',
        '#hanh-trinh-hoc',
        '#studyhub-ai',
        '#thu-vien',
        '#study-groups',
        '.sh-steps-grid',
        '.sh-audience-grid',
        '#goi-dich-vu',
        '.sh-commitment',
        '.sh-faq-list',
        '.sh-final-cta'
      ];
      const sections = Array.from(main.querySelectorAll(':scope > section'));
      return selectors.map((selector) => {
        const element = main.querySelector(selector);
        return sections.indexOf(element?.closest('section'));
      });
    });
    expect(sectionOrder.every((index, position) => index >= 0 && (position === 0 || index > sectionOrder[position - 1]))).toBe(true);
    const heroGallery = page.locator('[data-sh-home-gallery]');
    await expect(heroGallery.locator('[data-sh-gallery-video]')).toBeVisible();
    await expect(heroGallery.locator('[data-sh-gallery-video]')).toHaveAttribute('poster', '/assets/images/hero/studyhub-hero-01.webp');
    await expect(page.locator('.sh-home-course-grid .sh-discovery-card').first()).toBeVisible();
    await expect(page.locator('.sh-ai-card-head').getByText('Minh họa giao diện', { exact: true })).toBeVisible();
    await expect(heroGallery.locator('video')).toHaveCount(1);
    await expect(heroGallery.locator('button, figcaption, [role="status"], [role="group"]')).toHaveCount(0);
    expect(await heroGallery.locator('.sh-home-photo-frame').evaluate((frame) =>
      Array.from(frame.children).map((child) => child.tagName)
    )).toEqual(['VIDEO']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const mobileMenu = page.getByRole('button', { name: 'Mở menu điều hướng' });
    if (await mobileMenu.isVisible()) {
      const menuTarget = await mobileMenu.boundingBox();
      expect(menuTarget?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(menuTarget?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test('uses privacy-safe local translation across public and auth pages', async ({ page }) => {
    await page.route('https://cdn.gtranslate.net/**', (route) => route.abort());
    await page.addInitScript(() => {
      window.__gtranslateCalls = [];
      window.doGTranslate = (languagePair) => window.__gtranslateCalls.push(languagePair);
    });
    await page.goto('/');

    const languageGroup = page.locator('.sh-language-switcher:visible').first();
    const englishButton = languageGroup.locator('button[data-sh-language="en"]');
    await expect(languageGroup).toHaveAttribute('data-translation-mode', 'local');
    await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
    await expect(page.locator('script[src^="https://cdn.gtranslate.net/"]')).toHaveCount(0);
    await expect(englishButton).toHaveAttribute('aria-disabled', 'false');
    await expect(englishButton).toBeVisible();
    await expect(languageGroup.getByRole('button', { name: 'Chuyển sang Tiếng Việt' })).toHaveAttribute('aria-pressed', 'true');
    await englishButton.click();
    await expect(englishButton).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sh-nav-desktop')).toContainText('Home');
    await expect.poll(() => page.evaluate(() => window.__gtranslateCalls.length)).toBe(0);

    const backToTop = page.locator('[data-sh-back-to-top]');
    const arrowPaths = await page.locator('[data-sh-back-to-top]').evaluate((button) =>
      Array.from(button.querySelectorAll('svg path'), (path) => path.getAttribute('d'))
    );
    expect(arrowPaths).toEqual(['M12 19V5', 'm5 12 7-7 7 7']);
    await expect(backToTop).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(backToTop).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const backToTopSize = await backToTop.boundingBox();
    expect(backToTopSize?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(backToTopSize?.height ?? 0).toBeGreaterThanOrEqual(44);
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    await backToTop.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(8);

    await page.goto('/about');
    await expect(page.locator('.sh-language-switcher:visible').first()).toHaveAttribute('data-translation-mode', 'local');
    await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
    await expect(page.locator('script[src^="https://cdn.gtranslate.net/"]')).toHaveCount(0);
    await page.locator('.sh-language-switcher:visible').first().locator('button[data-sh-language="en"]').click();
    await expect(page.locator('.sh-inner-hero h1')).toContainText('Connect knowledge');
    await expect.poll(() => page.evaluate(() => window.__gtranslateCalls.length)).toBe(0);

    await page.goto('/login');
    await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
    const loginSwitcher = page.locator('.sh-language-switcher:visible').first();
    await expect(loginSwitcher).toHaveAttribute('data-translation-mode', 'local');
    const loginEnglish = loginSwitcher.locator('button[data-sh-language="en"]');
    await expect(loginEnglish).toHaveAttribute('aria-disabled', 'false');
    await loginEnglish.click();
    await expect(loginEnglish).toHaveAttribute('aria-pressed', 'true');
    await expect(loginSwitcher).toContainText('Account, course and AI content remain unchanged and are not sent to a translation service.');
    await expect.poll(() => page.evaluate(() => window.__gtranslateCalls.length)).toBe(0);
    await expect(page.locator('[data-sh-back-to-top]')).toHaveCount(1);
  });

  test('renders public course details and allows only explicitly enabled preview content', async ({ page }) => {
    await page.goto(`/courses/${fixture.courseSlug}`);
    await expect(page.locator('.gtranslate_wrapper')).toHaveCount(0);
    await expect(page.locator('script[src^="https://cdn.gtranslate.net/"]')).toHaveCount(0);
    await expect(page.locator('h1').getByText('Public course fixture')).toBeVisible();
    await expect(page.getByText('Public course overview fixture.').first()).toBeVisible();
    await expect(page.getByText('Locked lesson fixture')).toBeVisible();
    await expect(page.getByText('Secret locked content.')).toHaveCount(0);
    await expect(page.locator(`form[action="/courses/${fixture.courseSlug}/enroll"]`)).toHaveCount(0);
    const portalCourseLink = page.getByRole('link', { name: 'Mở khóa học trong Portal' }).first();
    const portalCourseUrl = new URL(await portalCourseLink.getAttribute('href'));
    expect(portalCourseUrl.origin).toBe('http://studyhub.app.local:3102');
    expect(portalCourseUrl.pathname).toBe(`/portal/courses/${fixture.courseSlug}`);
    await expect(page.getByRole('link', { name: 'Xem trước' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Public Instructor/ }).first()).toHaveAttribute('href', new RegExp(`/lecturers/profile-${fixture.suffix}`));
    await page.getByRole('link', { name: 'Xem trước' }).click();
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.locator('.sh-skip-link')).toHaveAttribute('href', '#main-content');
    await expect(page.getByText('Public preview content.')).toBeVisible();
    await expect(page.getByText('Secret locked content.')).toHaveCount(0);
    const denied = await page.request.get(`/courses/${fixture.courseSlug}/lessons/999999/preview`);
    expect(denied.status()).toBe(403);
    const draft = await page.request.get(`/courses/${fixture.draftSlug}`);
    expect(draft.status()).toBe(404);

    await page.goto(`/courses/${fixture.courseSlug}`);
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').first().click();
    await expect(page.locator('.sh-detail-main > section').first().getByRole('heading', { name: 'Course overview' })).toBeVisible();
    await expect(page.locator('#curriculum').getByRole('heading', { name: 'Course content' })).toBeVisible();
    await expect(page.locator('.sh-detail-heading h1')).toHaveText('Public course fixture');
    await expect(page.locator('.sh-detail-heading > .sh-public-lead')).toHaveText('Public course overview fixture.');
    await expect(page.getByText('Locked lesson fixture')).toBeVisible();
  });

  test('opens real course material and shows course-specific sources before enrollment', async ({ page }) => {
    await page.goto('/courses/ghi-chu-hieu-qua-he-thong-cornell');
    await expect(page.locator('h1')).toHaveText('Ghi chú hiệu quả bằng hệ thống Cornell');
    await expect(page.getByRole('heading', { name: 'Học liệu và nguồn tham khảo' })).toBeVisible();
    const guide = page.locator('.sh-course-preview-materials li').filter({ hasText: 'Cẩm nang ghi chú Cornell' });
    await expect(guide.getByRole('link', { name: 'Mở tài liệu' })).toHaveAttribute('href', '/materials/studyhub-cornell-notes.html');
    const handout = await page.request.get('/materials/studyhub-cornell-notes.html');
    expect(handout.status()).toBe(200);
    expect(await handout.text()).toContain('Ghi chú hiệu quả bằng hệ thống Cornell');
    const source = page.locator('.sh-course-preview-materials li').filter({ hasText: 'The Cornell Note-taking System' });
    await expect(source.getByRole('link', { name: 'Mở tài liệu' })).toHaveAttribute('href', 'https://lsc.cornell.edu/notes.html');
  });

  test('searches the lecturer directory and links only to public profiles', async ({ page }) => {
    await page.goto('/lecturers');
    await expect(page.getByRole('heading', { name: 'Khám phá giảng viên' })).toBeVisible();
    await expect(page.getByText('Public Instructor')).toBeVisible();
    await expect(page.getByText('Private Profile')).toHaveCount(0);
    await page.locator('#lecturer-q').fill('Node.js');
    await expect(page).toHaveURL(/q=Node/);
    await expect(page.getByText('Public Instructor')).toBeVisible();
    await page.getByRole('link', { name: 'Xem hồ sơ' }).first().click();
    await expect(page.getByRole('heading', { name: 'Public Instructor' })).toBeVisible();
    await expect(page.getByText('A longer public biography.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Khóa học công khai' })).toBeVisible();
    await page.locator('.sh-language-switcher:visible button[data-sh-language="en"]').click();
    await expect(page.getByRole('heading', { name: 'Published courses' })).toBeVisible();
    await expect(page.locator('.sh-profile-stat small')).toContainText('published courses');
    await expect(page.getByRole('heading', { name: 'Public Instructor' })).toBeVisible();
    await expect(page.getByText('A longer public biography.')).toBeVisible();
    await expect(page.getByText('Draft course fixture')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Public course fixture', exact: true })).toHaveAttribute('href', `/courses/${fixture.courseSlug}`);
    const hidden = await page.request.get(`/lecturers/hidden-${fixture.suffix}`);
    expect(hidden.status()).toBe(404);
  });

  test('keeps course, directory and profile layouts within desktop, tablet and mobile widths', async ({ page }) => {
    for (const target of ['/', '/about', '/ai', '/contact', '/privacy-policy', '/terms-of-service', '/courses', `/courses/${fixture.courseSlug}`, '/courses/on-thi-chu-dong-tu-danh-gia', '/lecturers', `/lecturers/profile-${fixture.suffix}`]) {
      await page.goto(target);
      await expect(page.locator('main')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test.describe('Phase 2 public information pages', () => {
  test('labels contact and legal pages as unpublished pending owner confirmation', async ({ page }) => {
    const pages = [
      { route: '/contact', vi: 'Liên hệ', en: 'Contact', noticeVi: 'Thông tin liên hệ chưa được công bố', noticeEn: 'Contact details have not been published' },
      { route: '/privacy-policy', vi: 'Chính sách quyền riêng tư', en: 'Privacy policy', noticeVi: 'Chính sách chưa được công bố', noticeEn: 'Privacy policy has not been published' },
      { route: '/terms-of-service', vi: 'Điều khoản dịch vụ', en: 'Terms of service', noticeVi: 'Điều khoản chưa được công bố', noticeEn: 'Terms have not been published' }
    ];

    for (const item of pages) {
      const response = await page.goto(item.route);
      expect(response.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: item.vi })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: item.noticeVi })).toBeVisible();

      const switcher = page.locator('.sh-language-switcher:visible').first();
      await switcher.locator('button[data-sh-language="en"]').click();
      await expect(page.getByRole('heading', { level: 1, name: item.en })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: item.noticeEn })).toBeVisible();

      await switcher.locator('button[data-sh-language="vi"]').click();
      await expect(page.getByRole('heading', { level: 1, name: item.vi })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Liên hệ', exact: true })).toHaveAttribute('href', '/contact');
      await expect(page.getByRole('link', { name: 'Chính sách quyền riêng tư', exact: true })).toHaveAttribute('href', '/privacy-policy');
      await expect(page.getByRole('link', { name: 'Điều khoản dịch vụ', exact: true })).toHaveAttribute('href', '/terms-of-service');
    }
  });
});
