const { test, expect } = require('@playwright/test');
const { getAccessibilityIssues } = require('./accessibility-helper');

async function expectNoHorizontalOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
}

async function createLearner(page) {
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill('Portal Learner');
  await page.getByLabel('Email').fill(`portal-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('studyhub-portal-secure-pass');
  await page.getByLabel('Nhập lại mật khẩu').fill('studyhub-portal-secure-pass');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).last().click();
  await expect(page).toHaveURL(/\/$/);
}

test.describe('Phase 4 Learner Portal', () => {
  test('enrolls, completes a lesson, saves a resource, joins a group and reads notifications', async ({ page }) => {
    await createLearner(page);
    await page.goto('/portal');
    await expect(page.getByRole('heading', { name: /Chào Portal/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Hành trình của bạn bắt đầu từ đây' })).toBeVisible();

    await page.goto('/portal/courses');
    await expect(page.getByRole('heading', { name: 'Khóa học đang mở' })).toBeVisible();
    await expect(page.getByText('Nội dung minh họa').first()).toHaveCount(0);
    await page.goto('/portal/courses/hoc-tap-chu-dong');
    await page.getByRole('link', { name: /Làm bài đánh giá miễn phí/ }).click();
    await expect(page.getByRole('heading', { name: 'Tìm điểm bắt đầu phù hợp' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.getByLabel('Mục tiêu học tập').fill('Build a consistent learning habit');
    for (const radio of await page.locator('input[name^="q_"][value="a"]').all()) await radio.check();
    await page.getByRole('checkbox', { name: /Tôi đồng ý gửi mục tiêu/ }).check();
    await page.getByRole('button', { name: 'Nộp bài và nhận tư vấn' }).click();
    await expect(page.getByRole('heading', { name: 'Kết quả của bạn' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expect(page.getByRole('heading', { name: 'Gợi ý dựa trên thông tin của bạn' })).toBeVisible();
    await page.getByRole('button', { name: 'Chủ động đăng ký khóa học' }).click();
    await expect(page.getByText('Đã tham gia khóa học', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: /Chu trình học có chủ đích/ }).click();
    await expect(page.getByRole('heading', { name: 'Chu trình học có chủ đích' })).toBeVisible();
    await page.getByRole('button', { name: /Đánh dấu hoàn thành/ }).click();
    await expect(page.locator('.sh-alert[role="status"]')).toContainText('Đã ghi nhận bài học hoàn thành');

    await page.goto('/portal/courses/hoc-tap-chu-dong');
    const goalSheet = page.locator('.sh-material-row').filter({ hasText: 'Cẩm nang học tập chủ động' });
    await goalSheet.getByRole('button', { name: 'L\u01b0u th\u01b0 vi\u1ec7n' }).click();
    await expect(page).toHaveURL(/\/portal\/library\?saved=1$/);
    await expect(page.getByText('Cẩm nang học tập chủ động')).toBeVisible();
    await expect(page.locator('.sh-library-entry .sh-badge--warning')).toHaveCount(0);

    await page.goto('/portal/groups');
    await page.getByRole('button', { name: 'Tham gia nhóm' }).first().click();
    await expect(page.locator('.sh-alert[role="status"]')).toContainText('Bạn đã tham gia nhóm học');
    await expect(page.getByText('Nhóm minh họa').first()).toBeVisible();

    await page.goto('/portal/notifications');
    await expect(page.getByRole('heading', { name: 'Thông báo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '\u0110\u00e3 tham gia kh\u00f3a h\u1ecdc' })).toBeVisible();
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).first().click();
    await expect(page.getByRole('button', { name: 'Đánh dấu đã đọc' })).toHaveCount(2);

    await page.goto('/portal');
    await expect(page.getByText('1', { exact: true }).first()).toBeVisible();
  });

  test('requires an authenticated learner for portal pages', async ({ page }) => {
    const response = await page.goto('/portal');
    expect(response.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test('keeps the redesigned learner dashboard within every target viewport', async ({ page }) => {
    await createLearner(page);
    await page.goto('/portal');
    await expect(page.locator('.sh-dashboard-welcome')).toBeVisible();
    const activeNav = page.locator('.sh-portal-nav a[aria-current="page"]');
    await expect(activeNav).toHaveCount(1);
    const navTarget = await activeNav.boundingBox();
    expect(navTarget?.height ?? 0).toBeGreaterThanOrEqual(44);
    const signOut = await page.getByRole('button', { name: 'Đăng xuất' }).boundingBox();
    expect(signOut?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(signOut?.height ?? 0).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalOverflow(page);
  });

  test('keeps learner portal screens within the target viewport', async ({ page }) => {
    await createLearner(page);
    for (const route of ['/portal', '/portal/courses', '/portal/courses/hoc-tap-chu-dong', '/portal/courses/hoc-tap-chu-dong/assessment', '/portal/library', '/portal/groups', '/portal/notifications']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      const issues = await getAccessibilityIssues(page);
      expect(issues.unnamedControls, `${route} has unlabeled controls`).toEqual([]);
      expect(issues.imagesWithoutAlt, `${route} has images without an alt attribute`).toEqual([]);
    }
  });

  test('shows sourced course content and linked materials in the catalog', async ({ page }) => {
    await createLearner(page);
    await page.goto('/portal/courses');
    await expect(page.getByText('Nội dung minh họa').first()).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Khóa học đang mở' })).toBeVisible();
    await expect(page.getByText(/bài học trong dữ liệu mẫu/).first()).toHaveCount(0);
    await page.goto('/courses/hoc-tap-chu-dong');
    await expect(page.getByRole('heading', { name: 'Học liệu và nguồn tham khảo' })).toBeVisible();
    const studySource = page.locator('.sh-course-preview-materials li').filter({ hasText: 'Nghiên cứu: kỹ thuật học tập hiệu quả' });
    await expect(studySource.getByRole('link', { name: 'Mở tài liệu' })).toHaveAttribute('href', 'https://pubmed.ncbi.nlm.nih.gov/26173288/');
  });
});
