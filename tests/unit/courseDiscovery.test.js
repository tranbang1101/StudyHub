import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as discovery from '../../src/services/courseDiscoveryService';

describe('Public course discovery', () => {
  let db;

  afterEach(() => {
    if (db?.open) db.close();
    db = null;
  });

  function init() {
    db = initializeDatabase(':memory:').db;
    return db;
  }

  function addCourse({ slug, title, description = 'A database-backed course.', category = 'ky-nang-hoc-tap', published = 1, lecturerName = null, createdAt = '2026-01-01 00:00:00', lessons = 0 }) {
    const categoryId = db.prepare('SELECT id FROM course_categories WHERE slug = ?').get(category)?.id || null;
    let lecturerId = null;
    if (lecturerName) {
      const roleId = db.prepare("SELECT id FROM roles WHERE code = 'lecturer'").get().id;
      const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
      lecturerId = Number(db.prepare(`
        INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id)
        VALUES (?, 'test-hash', ?, ?, ?)
      `).run(`${slug}@example.test`, lecturerName, roleId, tierId).lastInsertRowid);
      db.prepare(`INSERT INTO lecturer_public_profiles(user_id,slug,display_name,is_public) VALUES(?,?,?,1)`)
        .run(lecturerId, `${slug}-public-profile`, lecturerName);
    }
    const courseId = Number(db.prepare(`
      INSERT INTO courses (slug, title, description, category_id, lecturer_id, is_published, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(slug, title, description, categoryId, lecturerId, published, createdAt).lastInsertRowid);
    if (lessons > 0) {
      const moduleId = Number(db.prepare('INSERT INTO course_modules (course_id, title, position) VALUES (?, ?, 1)').run(courseId, 'Module').lastInsertRowid);
      const insertLesson = db.prepare('INSERT INTO lessons (module_id, title, position) VALUES (?, ?, ?)');
      for (let index = 1; index <= lessons; index += 1) insertLesson.run(moduleId, `Lesson ${index}`, index);
    }
    return courseId;
  }

  it('lists only published public courses with database-backed instructors, categories and lesson counts', () => {
    init();
    addCourse({ slug: 'published-course', title: 'Published Course', lecturerName: 'Nguyễn An', lessons: 2 });
    addCourse({ slug: 'draft-course', title: 'Draft Course', published: 0 });

    const result = discovery.getCourses(db);
    expect(result.catalogTotal).toBe(7);
    expect(result.courses.map((course) => course.slug)).toContain('published-course');
    expect(result.courses.map((course) => course.slug)).not.toContain('draft-course');
    expect(result.courses.find((course) => course.slug === 'published-course')).toMatchObject({
      instructor_name: 'Nguyễn An', lesson_count: 2, category_slug: 'ky-nang-hoc-tap'
    });
  });

  it('searches course title, description, category and instructor with bound parameters', () => {
    init();
    addCourse({ slug: 'teacher-search', title: 'A course', description: 'Database lessons', lecturerName: 'Lê Minh' });

    expect(discovery.getCourses(db, { q: 'teacher-search' }).total).toBe(0);
    expect(discovery.getCourses(db, { q: 'database LESSONS' }).total).toBe(1);
    expect(discovery.getCourses(db, { q: 'kỹ năng học tập' }).total).toBe(4);
    expect(discovery.getCourses(db, { q: 'lê minh' }).total).toBe(1);
    expect(discovery.getCourses(db, { q: "%' OR 1=1 --" }).total).toBe(0);
  });

  it('filters by category and sorts newest, oldest and title both ways', () => {
    init();
    db.prepare("UPDATE courses SET created_at = '2024-01-01 00:00:00'").run();
    addCourse({ slug: 'older-z', title: 'Zeta', createdAt: '2020-01-01 00:00:00' });
    addCourse({ slug: 'newer-a', title: 'Alpha', category: 'doc-hieu-tai-lieu', createdAt: '2026-01-01 00:00:00' });

    const readingCourses = discovery.getCourses(db, { category: 'doc-hieu-tai-lieu' }).courses.map((course) => course.slug);
    expect(readingCourses).toContain('newer-a');
    expect(readingCourses).toContain('ky-nang-doc-hieu');
    expect(readingCourses).toContain('ghi-chu-hieu-qua-he-thong-cornell');
    expect(readingCourses).toContain('tim-kiem-danh-gia-nguon-hoc-thuat');
    expect(readingCourses).toHaveLength(4);
    expect(discovery.getCourses(db, { sort: 'newest' }).courses[0].slug).toBe('newer-a');
    expect(discovery.getCourses(db, { sort: 'oldest' }).courses[0].slug).toBe('older-z');
    expect(discovery.getCourses(db, { sort: 'title-asc' }).courses[0].title).toBe('Alpha');
    expect(discovery.getCourses(db, { sort: 'title-desc' }).courses[0].title).toBe('Ôn thi chủ động và tự đánh giá');
  });

  it('paginates in SQL and clamps an out-of-range page to the final page', () => {
    init();
    for (let index = 0; index < 13; index += 1) {
      addCourse({ slug: `pagination-${index}`, title: `Pagination ${index}` });
    }

    const pageOne = discovery.getCourses(db, { q: 'Pagination', page: '1' });
    const pageTwo = discovery.getCourses(db, { q: 'Pagination', page: '2', view: 'list' });
    const clamped = discovery.getCourses(db, { q: 'Pagination', page: '100' });
    expect(pageOne).toMatchObject({ total: 13, totalPages: 2, firstResult: 1, lastResult: 9 });
    expect(pageOne.courses).toHaveLength(9);
    expect(pageTwo).toMatchObject({ state: { page: 2, view: 'list' }, firstResult: 10, lastResult: 13 });
    expect(pageTwo.courses).toHaveLength(4);
    expect(clamped.state.page).toBe(2);
  });

  it('validates query parameters and builds links that retain discovery state', () => {
    expect(() => discovery.parseDiscoveryQuery({ sort: 'rating' })).toThrow(discovery.CourseDiscoveryValidationError);
    expect(() => discovery.parseDiscoveryQuery({ view: ['grid', 'list'] })).toThrow(discovery.CourseDiscoveryValidationError);
    expect(() => discovery.parseDiscoveryQuery({ page: '0' })).toThrow(discovery.CourseDiscoveryValidationError);
    expect(() => discovery.parseDiscoveryQuery({ q: 'x'.repeat(101) })).toThrow(discovery.CourseDiscoveryValidationError);
    expect(() => discovery.parseDiscoveryQuery({ price: 'free' })).toThrow(discovery.CourseDiscoveryValidationError);
    expect(discovery.buildDiscoveryUrl({ q: 'javascript', category: 'programming', sort: 'newest', view: 'grid', page: 1 }, { view: 'list' }))
      .toBe('/courses?q=javascript&category=programming&sort=newest&view=list&page=1');
  });
});
