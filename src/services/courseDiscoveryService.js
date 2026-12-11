const PAGE_SIZE = 9;
const SORTS = new Set(['newest', 'oldest', 'title-asc', 'title-desc']);
const VIEWS = new Set(['grid', 'list']);
const SORT_SQL = {
  newest: 'c.created_at DESC, c.id DESC',
  oldest: 'c.created_at ASC, c.id ASC',
  'title-asc': 'c.title COLLATE NOCASE ASC, c.id ASC',
  'title-desc': 'c.title COLLATE NOCASE DESC, c.id DESC'
};
const ALLOWED_QUERY_KEYS = new Set(['q', 'category', 'sort', 'view', 'page']);

class CourseDiscoveryValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CourseDiscoveryValidationError';
    this.statusCode = 400;
  }
}

function readQueryString(query, key, fallback = '') {
  const value = query[key];
  if (value === undefined) return fallback;
  if (typeof value !== 'string') throw new CourseDiscoveryValidationError(`Tham số “${key}” không hợp lệ.`);
  return value;
}

function parseDiscoveryQuery(query = {}) {
  for (const key of Object.keys(query)) {
    if (!ALLOWED_QUERY_KEYS.has(key)) throw new CourseDiscoveryValidationError(`Tham số “${key}” không được hỗ trợ.`);
  }
  const q = readQueryString(query, 'q').trim();
  const category = readQueryString(query, 'category').trim();
  const sort = readQueryString(query, 'sort', 'newest');
  const view = readQueryString(query, 'view', 'grid');
  const rawPage = readQueryString(query, 'page', '1');

  if (q.length > 100) throw new CourseDiscoveryValidationError('Từ khóa tìm kiếm không được vượt quá 100 ký tự.');
  if (category && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category)) {
    throw new CourseDiscoveryValidationError('Danh mục được chọn không hợp lệ.');
  }
  if (!SORTS.has(sort)) throw new CourseDiscoveryValidationError('Kiểu sắp xếp không hợp lệ.');
  if (!VIEWS.has(view)) throw new CourseDiscoveryValidationError('Kiểu hiển thị không hợp lệ.');
  if (!/^[1-9]\d*$/.test(rawPage) || !Number.isSafeInteger(Number(rawPage))) {
    throw new CourseDiscoveryValidationError('Số trang không hợp lệ.');
  }

  return { q, category, sort, view, page: Number(rawPage) };
}

function createWhere(state) {
  const clauses = ['c.is_published = 1'];
  const params = [];

  if (state.category) {
    clauses.push('category.slug = ?');
    params.push(state.category);
  }

  if (state.q) {
    const term = `%${state.q.replace(/[\\%_]/g, '\\$&')}%`;
    clauses.push(`(
      c.title LIKE ? ESCAPE '\\'
      OR c.description LIKE ? ESCAPE '\\'
      OR category.name LIKE ? ESCAPE '\\'
      OR instructor_profile.display_name LIKE ? ESCAPE '\\'
    )`);
    params.push(term, term, term, term);
  }

  return { sql: clauses.join(' AND '), params };
}

function getCategories(db) {
  return db.prepare(`
    SELECT category.id, category.slug, category.name, COUNT(course.id) AS course_count
    FROM course_categories category
    JOIN courses course ON course.category_id = category.id AND course.is_published = 1
    GROUP BY category.id
    ORDER BY category.name COLLATE NOCASE ASC
  `).all();
}

function getCourses(db, rawQuery = {}) {
  const state = parseDiscoveryQuery(rawQuery);
  const categories = getCategories(db);
  if (state.category && !categories.some((category) => category.slug === state.category)) {
    throw new CourseDiscoveryValidationError('Danh mục này chưa có khóa học công khai.');
  }

  const where = createWhere(state);
  const total = db.prepare(`
    SELECT COUNT(*) AS count
    FROM courses c
    LEFT JOIN course_categories category ON category.id = c.category_id
    LEFT JOIN lecturer_public_profiles instructor_profile ON instructor_profile.user_id = c.lecturer_id AND instructor_profile.is_public = 1
      AND EXISTS(SELECT 1 FROM users iu JOIN roles ir ON ir.id=iu.role_id WHERE iu.id=instructor_profile.user_id AND iu.status='active' AND ir.code='lecturer')
    WHERE ${where.sql}
  `).get(...where.params).count;
  const catalogTotal = db.prepare('SELECT COUNT(*) AS count FROM courses WHERE is_published = 1').get().count;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  state.page = Math.min(state.page, totalPages);
  const offset = (state.page - 1) * PAGE_SIZE;

  const courses = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.is_demo, c.created_at,
      category.slug AS category_slug, category.name AS category_name,
      instructor_profile.display_name AS instructor_name,
      COALESCE(lesson_counts.lesson_count, 0) AS lesson_count
    FROM courses c
    LEFT JOIN course_categories category ON category.id = c.category_id
    LEFT JOIN lecturer_public_profiles instructor_profile ON instructor_profile.user_id = c.lecturer_id AND instructor_profile.is_public = 1
      AND EXISTS(SELECT 1 FROM users iu JOIN roles ir ON ir.id=iu.role_id WHERE iu.id=instructor_profile.user_id AND iu.status='active' AND ir.code='lecturer')
    LEFT JOIN (
      SELECT modules.course_id, COUNT(lesson.id) AS lesson_count
      FROM course_modules modules
      JOIN lessons lesson ON lesson.module_id = modules.id
      GROUP BY modules.course_id
    ) lesson_counts ON lesson_counts.course_id = c.id
    WHERE ${where.sql}
    ORDER BY ${SORT_SQL[state.sort]}
    LIMIT ? OFFSET ?
  `).all(...where.params, PAGE_SIZE, offset);

  const firstPage = Math.max(1, state.page - 2);
  const lastPage = Math.min(totalPages, state.page + 2);
  const pages = Array.from({ length: lastPage - firstPage + 1 }, (_, index) => firstPage + index);

  return {
    state,
    categories,
    courses,
    total,
    catalogTotal,
    totalPages,
    pages,
    pageSize: PAGE_SIZE,
    firstResult: total ? offset + 1 : 0,
    lastResult: total ? offset + courses.length : 0
  };
}

function buildDiscoveryUrl(state, overrides = {}) {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set('q', next.q);
  if (next.category) params.set('category', next.category);
  params.set('sort', next.sort || 'newest');
  params.set('view', next.view || 'grid');
  params.set('page', String(next.page || 1));
  return `/courses?${params.toString()}`;
}

function emptyDiscoveryResult() {
  return {
    state: { q: '', category: '', sort: 'newest', view: 'grid', page: 1 },
    categories: [],
    courses: [],
    total: 0,
    catalogTotal: 0,
    totalPages: 1,
    pages: [1],
    pageSize: PAGE_SIZE,
    firstResult: 0,
    lastResult: 0
  };
}

module.exports = {
  PAGE_SIZE,
  CourseDiscoveryValidationError,
  parseDiscoveryQuery,
  getCategories,
  getCourses,
  buildDiscoveryUrl,
  emptyDiscoveryResult
};
