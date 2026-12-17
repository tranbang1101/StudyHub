const path = require('path');
const Database = require('better-sqlite3');
const { test, expect } = require('@playwright/test');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../../data/studyhub.e2e.db');

function cleanupPaginationCourses() {
  const db = new Database(dbPath);
  try {
    db.prepare("DELETE FROM courses WHERE slug LIKE 'web03-batch-%'").run();
  } finally {
    db.close();
  }
}

function addPaginationCourses() {
  const db = new Database(dbPath);
  try {
    const categoryId = db.prepare("SELECT id FROM course_categories WHERE slug = 'ky-nang-hoc-tap'").get().id;
    const insert = db.prepare(`
      INSERT INTO courses (slug, title, description, category_id, is_published, created_at)
      VALUES (?, ?, ?, ?, 1, ?)
    `);
    const createBatch = db.transaction(() => {
      for (let index = 1; index <= 10; index += 1) {
        insert.run(
          `web03-batch-${Date.now()}-${index}`,
          `WEB03 Batch Course ${index}`,
          'A real database row for testing course discovery pagination.',
          categoryId,
          `2026-02-${String(index).padStart(2, '0')} 12:00:00`
        );
      }
    });
    createBatch();
  } finally {
    db.close();
  }
}

test.describe('WEB-03 Course Discovery', () => {
  test.beforeEach(() => cleanupPaginationCourses());
  test.afterEach(() => cleanupPaginationCourses());

  test('renders database courses and fits each viewport without invented course metrics', async ({ page }, testInfo) => {
    await page.goto('/courses');
    await expect(page).toHaveTitle(/Khám phá khóa học/);
    await expect(page.getByRole('heading', { name: 'Khám phá khóa học' })).toBeVisible();
    await expect(page.getByText('Tìm kiếm kiến thức mới và xây dựng hành trình học tập phù hợp với mục tiêu của bạn.')).toBeVisible();
    await expect(page.locator('.sh-discovery-card').first()).toBeVisible();
    expect(await page.locator('.sh-discovery-card').count()).toBeGreaterThanOrEqual(2);
    await expect(page.getByText('Miễn phí').first()).toBeVisible();
    await expect(page.getByText('bài đánh giá')).toHaveCount(0);

    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
    if (testInfo.project.name === 'mobile-chromium') {
      await expect(page.getByRole('button', { name: /Bộ lọc/ })).toBeVisible();
      await expect(page.locator('.sh-course-filter-sidebar')).toBeHidden();
      await page.getByRole('button', { name: /Bộ lọc/ }).click();
      await expect(page.getByRole('dialog', { name: 'Bộ lọc' })).toBeVisible();
      await page.getByRole('button', { name: 'Đóng bộ lọc' }).click();
      await expect(page.getByRole('dialog', { name: 'Bộ lọc' })).toBeHidden();
    } else {
      await expect(page.locator('.sh-course-filter-sidebar')).toBeVisible();
    }
  });

  test('searches course content and applies category filters on the server', async ({ page }) => {
    await page.goto('/courses');
    await page.getByRole('searchbox', { name: 'Tìm khóa học' }).fill('đọc hiểu');
    await page.getByRole('searchbox', { name: 'Tìm khóa học' }).press('Enter');
    await expect(page).toHaveURL(/q=%C4%91%E1%BB%8Dc\+hi%E1%BB%83u/);
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Kỹ năng đọc hiểu tài liệu' })).toBeVisible();

    await page.goto('/courses?category=ky-nang-hoc-tap');
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'Học tập chủ động' })).toBeVisible();
    if (await page.getByRole('button', { name: /Bộ lọc/ }).isVisible()) {
      await page.getByRole('button', { name: /Bộ lọc/ }).click();
      await page.locator('#course-filter-sheet').getByRole('link', { name: 'Xóa tất cả' }).click();
    } else {
      await page.locator('.sh-course-filter-sidebar').getByRole('link', { name: 'Xóa tất cả' }).click();
    }
    await expect(page).toHaveURL(/\/courses$/);
    expect(await page.locator('.sh-discovery-card').count()).toBeGreaterThanOrEqual(2);
  });

  test('sorts, switches Grid/List and restores URL state with browser history', async ({ page }) => {
    await page.goto('/courses?q=đọc&category=doc-hieu-tai-lieu&sort=title-asc&view=grid&page=1');
    await expect(page.getByRole('article')).toHaveCount(1);
    await page.getByRole('link', { name: 'Hiển thị dạng danh sách' }).click();
    await expect(page).toHaveURL(/q=%C4%91%E1%BB%8Dc&category=doc-hieu-tai-lieu&sort=title-asc&view=list&page=1/);
    await expect(page.locator('.sh-course-grid')).toHaveClass(/sh-course-grid--list/);
    await page.reload();
    await expect(page.locator('.sh-course-grid')).toHaveClass(/sh-course-grid--list/);
    await page.goBack();
    await expect(page).toHaveURL(/view=grid/);
    await page.goForward();
    await expect(page).toHaveURL(/view=list/);

    await page.goto('/courses?sort=title-desc');
    const titles = await page.locator('.sh-discovery-card h2').allTextContents();
    expect(titles[0]).toBe('Ôn thi chủ động và tự đánh giá');
    expect(titles[0]).not.toBe(titles[1]);
  });

  test('paginates database rows, shows empty/error states, and exposes a retry path', async ({ page }) => {
    addPaginationCourses();
    await page.goto('/courses?q=WEB03+Batch&category=ky-nang-hoc-tap&sort=newest&view=grid&page=1');
    await expect(page.getByRole('article')).toHaveCount(9);
    await page.getByRole('link', { name: '2', exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByText('Trang 2 / 2')).toBeVisible();

    await page.goto('/courses?q=khong-co-khoa-hoc-phu-hop');
    await expect(page.getByRole('heading', { name: 'Chưa tìm thấy khóa học phù hợp' })).toBeVisible();
    await page.getByRole('link', { name: 'Xóa bộ lọc' }).click();
    await expect(page).toHaveURL(/\/courses\?/);

    const invalidResponse = await page.goto('/courses?sort=rating');
    expect(invalidResponse.status()).toBe(400);
    await expect(page.getByRole('alert')).toContainText('Kiểu sắp xếp không hợp lệ');
    await page.getByRole('link', { name: 'Thử lại' }).click();
    await expect(page).toHaveURL(/\/courses$/);
  });

  test('shows a loading state while a search request is pending', async ({ page }) => {
    await page.goto('/courses');
    await page.evaluate(() => {
      const form = document.querySelector('.sh-course-search');
      form.addEventListener('submit', (event) => event.preventDefault(), { once: true });
      form.requestSubmit();
    });
    await expect(page.locator('.sh-course-loading')).toBeVisible();
    await expect(page.locator('#course-discovery-results')).toHaveAttribute('aria-busy', 'true');
  });
});
