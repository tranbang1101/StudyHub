const portal = require('../services/learnerPortalService');

function renderDashboard(req, res, next) {
  try {
    res.render('learner/dashboard', {
      title: 'Không gian học tập — StudyHub',
      ...portal.getDashboard(req.app.locals.db, req.currentUser.id)
    });
  } catch (error) {
    next(error);
  }
}

function renderCourses(req, res, next) {
  try {
    res.render('learner/courses', {
      title: 'Khóa học của tôi — StudyHub',
      ...portal.getCourses(req.app.locals.db, req.currentUser.id),
      notice: req.query.enrolled === '1' ? 'Bạn đã tham gia khóa học.' : ''
    });
  } catch (error) {
    next(error);
  }
}

function renderCourse(req, res, next) {
  try {
    const course = portal.getCourse(req.app.locals.db, req.params.slug, req.currentUser.id);
    if (!course) return res.status(404).render('error', {
      title: '404 — Không tìm thấy khóa học', statusCode: 404,
      heading: 'Không tìm thấy khóa học', message: 'Khóa học này không tồn tại hoặc chưa được mở.'
    });
    return res.render('learner/course', {
      title: `${course.title} — StudyHub`,
      course,
      notice: req.query.enrolled === '1' ? 'Bạn đã tham gia khóa học.' : ''
    });
  } catch (error) {
    return next(error);
  }
}

function enrollCourse(req, res, next) {
  try {
    const result = portal.enrollCourse(req.app.locals.db, req.currentUser.id, req.params.slug);
    if (!result) return res.status(404).render('error', {
      title: '404 — Không tìm thấy khóa học', statusCode: 404,
      heading: 'Không tìm thấy khóa học', message: 'Khóa học này không tồn tại hoặc chưa được mở.'
    });
    if (result.requiresAssessment) return res.redirect(`/portal/assessment/${encodeURIComponent(result.course.slug)}`);
    if (result.alreadyEnrolled) return res.redirect(`/portal/courses/${encodeURIComponent(result.course.slug)}`);
    return res.redirect(`/portal/courses/${encodeURIComponent(result.course.slug)}?enrolled=1`);
  } catch (error) {
    return next(error);
  }
}

function renderLesson(req, res, next) {
  try {
    const lessonId = Number.parseInt(req.params.lessonId, 10);
    if (!Number.isSafeInteger(lessonId) || lessonId < 1) return res.status(404).render('error', {
      title: '404 — Không tìm thấy bài học', statusCode: 404,
      heading: 'Không tìm thấy bài học', message: 'Bài học này không tồn tại.'
    });
    const lesson = portal.getLesson(req.app.locals.db, req.params.slug, lessonId, req.currentUser.id);
    if (!lesson) return res.status(404).render('error', {
      title: '404 — Không tìm thấy bài học', statusCode: 404,
      heading: 'Không tìm thấy bài học', message: 'Bài học không tồn tại hoặc bạn chưa tham gia khóa học.'
    });
    return res.render('learner/lesson', {
      title: `${lesson.title} — StudyHub`,
      lesson,
      notice: req.query.completed === '1' ? 'Đã ghi nhận bài học hoàn thành.' : ''
    });
  } catch (error) {
    return next(error);
  }
}

function completeLesson(req, res, next) {
  try {
    const lessonId = Number.parseInt(req.params.lessonId, 10);
    if (!Number.isSafeInteger(lessonId) || lessonId < 1) return res.status(404).render('error', {
      title: '404 — Không tìm thấy bài học', statusCode: 404,
      heading: 'Không tìm thấy bài học', message: 'Bài học này không tồn tại.'
    });
    const result = portal.completeLesson(req.app.locals.db, req.currentUser.id, req.params.slug, lessonId);
    if (!result) return res.status(404).render('error', {
      title: '404 — Không tìm thấy bài học', statusCode: 404,
      heading: 'Không tìm thấy bài học', message: 'Bài học không tồn tại hoặc bạn chưa tham gia khóa học.'
    });
    return res.redirect(`/portal/courses/${encodeURIComponent(req.params.slug)}/lessons/${lessonId}?completed=1`);
  } catch (error) {
    return next(error);
  }
}

function renderLibrary(req, res, next) {
  try {
    res.render('learner/library', {
      title: 'Thư viện của tôi — StudyHub',
      items: portal.getLibrary(req.app.locals.db, req.currentUser.id),
      notice: req.query.saved === '1' ? 'Đã lưu tài liệu vào thư viện.' : ''
    });
  } catch (error) {
    next(error);
  }
}

function saveMaterial(req, res, next) {
  try {
    const materialId = Number.parseInt(req.params.materialId, 10);
    if (!Number.isSafeInteger(materialId) || materialId < 1) return res.status(404).render('error', {
      title: '404 — Không tìm thấy tài liệu', statusCode: 404,
      heading: 'Không tìm thấy tài liệu', message: 'Tài liệu này không tồn tại hoặc bạn chưa tham gia khóa học.'
    });
    const result = portal.saveMaterial(req.app.locals.db, req.currentUser.id, materialId);
    if (!result) return res.status(404).render('error', {
      title: '404 — Không tìm thấy tài liệu', statusCode: 404,
      heading: 'Không tìm thấy tài liệu', message: 'Tài liệu này không tồn tại hoặc bạn chưa tham gia khóa học.'
    });
    return res.redirect('/portal/library?saved=1');
  } catch (error) {
    return next(error);
  }
}

function removeLibraryItem(req, res, next) {
  const itemId = Number.parseInt(req.params.itemId, 10);
  if (!Number.isSafeInteger(itemId) || itemId < 1) return res.status(404).render('error', {
    title: '404 — Không tìm thấy mục thư viện', statusCode: 404,
    heading: 'Không tìm thấy mục thư viện', message: 'Mục này không tồn tại trong thư viện của bạn.'
  });
  try {
    portal.removeLibraryItem(req.app.locals.db, req.currentUser.id, itemId);
    return res.redirect('/portal/library');
  } catch (error) {
    return next(error);
  }
}

function renderGroups(req, res, next) {
  try {
    res.render('learner/groups', {
      title: 'Study Groups — StudyHub',
      groups: portal.getStudyGroups(req.app.locals.db, req.currentUser.id),
      notice: req.query.joined === '1' ? 'Bạn đã tham gia nhóm học.' : ''
    });
  } catch (error) {
    next(error);
  }
}

function joinGroup(req, res, next) {
  try {
    const result = portal.joinStudyGroup(req.app.locals.db, req.currentUser.id, req.params.slug);
    if (!result) return res.status(404).render('error', {
      title: '404 — Không tìm thấy nhóm', statusCode: 404,
      heading: 'Không tìm thấy nhóm', message: 'Nhóm học này không tồn tại hoặc đã đóng.'
    });
    return res.redirect('/portal/groups?joined=1');
  } catch (error) {
    return next(error);
  }
}

function renderNotifications(req, res, next) {
  try {
    res.render('learner/notifications', {
      title: 'Thông báo — StudyHub',
      notifications: portal.getNotifications(req.app.locals.db, req.currentUser.id)
    });
  } catch (error) {
    next(error);
  }
}

function markNotificationRead(req, res, next) {
  const notificationId = Number.parseInt(req.params.notificationId, 10);
  if (!Number.isSafeInteger(notificationId) || notificationId < 1) return res.status(404).render('error', {
    title: '404 — Không tìm thấy thông báo', statusCode: 404,
    heading: 'Không tìm thấy thông báo', message: 'Thông báo này không tồn tại.'
  });
  try {
    portal.markNotificationRead(req.app.locals.db, req.currentUser.id, notificationId);
    return res.redirect('/portal/notifications');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  renderDashboard,
  renderCourses,
  renderCourse,
  enrollCourse,
  renderLesson,
  completeLesson,
  renderLibrary,
  saveMaterial,
  removeLibraryItem,
  renderGroups,
  joinGroup,
  renderNotifications,
  markNotificationRead
};
