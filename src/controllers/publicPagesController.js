const pages = require('../services/publicPagesService');
const learnerPortal = require('../services/learnerPortalService');

function missing(res, entity) {
  return res.status(404).render('error', { title: 'Không tìm thấy nội dung — StudyHub', statusCode: 404, heading: 'Không tìm thấy nội dung', message: `${entity} không tồn tại hoặc chưa được công khai.` });
}

function renderCourse(req, res, next) {
  try {
    const course = pages.getPublicCourse(req.app.locals.db, req.params.slug, req.currentUser?.id || 0);
    if (!course) return missing(res, 'Khóa học');
    return res.render('public/course-detail', {
      title: `${course.title} — Khóa học miễn phí | StudyHub`,
      metaDescription: course.description.slice(0, 160), course,
      notice: req.query.enrolled === '1' ? 'Bạn đã tham gia khóa học.' : ''
    });
  } catch (error) { return next(error); }
}

function renderPreview(req, res, next) {
  const id = Number(req.params.lessonId);
  if (!Number.isSafeInteger(id) || id < 1) return missing(res, 'Bài học');
  try {
    const lesson = pages.getPreviewLesson(req.app.locals.db, req.params.slug, id);
    if (!lesson) return res.status(403).render('error', { title: 'Bài học bị khóa — StudyHub', statusCode: 403, heading: 'Bài học này đang khóa', message: 'Nội dung chỉ dành cho người học đã tham gia khóa học.' });
    return res.render('public/lesson-preview', { title: `${lesson.title} — Bản xem trước`, lesson, metaDescription: lesson.summary });
  } catch (error) { return next(error); }
}

function enroll(req, res, next) {
  if (!req.currentUser) return res.redirect(`/login?next=${encodeURIComponent(`/courses/${req.params.slug}`)}`);
  if (req.currentUser.role_code !== 'learner') return res.status(403).render('error', { title: 'Không đủ quyền — StudyHub', statusCode: 403, heading: 'Không thể tham gia khóa học', message: 'Chức năng này dành cho tài khoản người học.' });
  try {
    const result = learnerPortal.enrollCourse(req.app.locals.db, req.currentUser.id, req.params.slug);
    if (!result) return missing(res, 'Khóa học');
    return res.redirect(`/courses/${encodeURIComponent(result.course.slug)}?enrolled=1`);
  } catch (error) { return next(error); }
}

function renderLecturers(req, res, next) {
  try {
    const data = pages.getLecturers(req.app.locals.db, req.query);
    return res.render('public/lecturers', { title: 'Khám phá giảng viên — StudyHub', metaDescription: 'Tìm kiếm giảng viên công khai, khám phá chuyên môn và các khóa học.', upgradeRequested: req.query.upgradeRequested === '1', ...data });
  } catch (error) {
    if (error instanceof pages.LecturerQueryError) return res.status(400).render('error', { title: 'Bộ lọc không hợp lệ — StudyHub', statusCode: 400, heading: 'Bộ lọc không hợp lệ', message: error.message });
    return next(error);
  }
}

function submitLecturerUpgradeRequest(req, res, next) {
  if (!req.currentUser) return res.redirect(`/login?next=${encodeURIComponent('/lecturers#become-lecturer')}`);
  if (req.currentUser.role_code !== 'learner') return res.status(403).render('error', { title: 'Không đủ quyền — StudyHub', statusCode: 403, heading: 'Không thể gửi yêu cầu', message: 'Chỉ tài khoản người học có thể gửi yêu cầu trở thành giảng viên.' });
  try {
    if (!pages.submitLecturerUpgradeRequest(req.app.locals.db, req.currentUser.id)) return res.status(403).render('error', { title: 'Không thể gửi yêu cầu — StudyHub', statusCode: 403, heading: 'Không thể gửi yêu cầu', message: 'Tài khoản hiện không đủ điều kiện gửi yêu cầu.' });
    return res.redirect('/lecturers?upgradeRequested=1#become-lecturer');
  } catch (error) { return next(error); }
}

function renderLecturer(req, res, next) {
  try {
    if (Object.keys(req.query).some((key) => key !== 'page') || (req.query.page !== undefined && (typeof req.query.page !== 'string' || !/^[1-9]\d{0,4}$/.test(req.query.page)))) {
      return res.status(400).render('error', { title: 'Tham số không hợp lệ — StudyHub', statusCode: 400, heading: 'Tham số không hợp lệ', message: 'Trang khóa học không hợp lệ.' });
    }
    const profile = pages.getLecturerProfile(req.app.locals.db, req.params.slug, req.currentUser?.id || 0, Number(req.query.page || 1));
    if (!profile) return missing(res, 'Hồ sơ giảng viên');
    return res.render('public/lecturer-profile', {
      title: `${profile.display_name} — Giảng viên StudyHub`,
      metaDescription: profile.short_bio || profile.headline || `Hồ sơ giảng viên ${profile.display_name} trên StudyHub.`, profile,
      followError: req.query.followError === '1'
    });
  } catch (error) { return next(error); }
}

function follow(req, res, next) {
  const db = req.app.locals.db;
  if (!req.currentUser) return res.redirect(`/login?next=${encodeURIComponent(`/lecturers/${req.params.slug}`)}`);
  if (req.currentUser.role_code !== 'learner') return res.status(403).render('error', { title: 'Không đủ quyền — StudyHub', statusCode: 403, heading: 'Không thể theo dõi giảng viên', message: 'Chức năng này dành cho tài khoản người học.' });
  try {
    const profile = db.prepare('SELECT user_id FROM lecturer_public_profiles WHERE slug=? AND is_public=1').get(req.params.slug);
    if (!profile || !pages.setFollow(db, req.currentUser.id, profile.user_id, req.params.action === 'follow')) return missing(res, 'Hồ sơ giảng viên');
    return res.redirect(`/lecturers/${encodeURIComponent(req.params.slug)}`);
  } catch (error) { return next(error); }
}

module.exports = { renderCourse, renderPreview, enroll, renderLecturers, submitLecturerUpgradeRequest, renderLecturer, follow };
