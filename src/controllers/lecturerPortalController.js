const portal = require('../services/lecturerPortalService');
const learnerPortal = require('../services/learnerPortalService');
const assessment = require('../services/assessmentService');

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function renderDashboard(req, res, next) {
  try {
    res.render('lecturer/dashboard', {
      title: 'Lecturer workspace - StudyHub',
      ...portal.getDashboard(req.app.locals.db, req.currentUser.id)
    });
  } catch (error) {
    next(error);
  }
}

function renderNotifications(req, res, next) {
  try {
    return res.render('lecturer/notifications', {
      title: 'Thông báo — StudyHub',
      notifications: learnerPortal.getNotifications(req.app.locals.db, req.currentUser.id)
    });
  } catch (error) { return next(error); }
}

function markNotificationRead(req, res, next) {
  const id = Number(req.params.notificationId);
  if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(404);
  try {
    learnerPortal.markNotificationRead(req.app.locals.db, req.currentUser.id, id);
    return res.redirect('/lecturer/notifications');
  } catch (error) { return next(error); }
}

function renderNewCourse(req, res) {
  res.render('lecturer/course-new', {
    title: 'Create a course - StudyHub',
    error: req.query.error === 'invalid' ? 'Please provide a course title and description.' : ''
  });
}

function createCourse(req, res, next) {
  try {
    const courseId = portal.createCourse(req.app.locals.db, req.currentUser.id, req.body);
    return res.redirect(`/lecturer/courses/${courseId}?created=1`);
  } catch (error) {
    if (error.message.includes('required')) return res.redirect('/lecturer/courses/new?error=invalid');
    return next(error);
  }
}

function renderCourse(req, res, next) {
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try {
    const course = portal.getCourse(req.app.locals.db, req.currentUser.id, courseId);
    if (!course) return res.status(404).render('error', {
      title: '404 - Course not found', statusCode: 404,
      heading: 'Course not found', message: 'This course is not available in your lecturer workspace.'
    });
    return res.render('lecturer/course', {
      title: `${course.title} - Lecturer workspace`,
      course,
      notice: req.query.created === '1' ? 'Course created as a draft.' : req.query.question === 'created' ? 'Assessment question saved.' : req.query.question === 'updated' ? 'Assessment question visibility updated.' : '',
      error: req.query.error === 'invalid' ? 'Please review the fields and use valid http or https links.' : req.query.question === 'invalid' ? 'Please complete the question and all four distinct answer options.' : ''
    });
  } catch (error) {
    return next(error);
  }
}

function addModule(req, res, next) {
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try {
    const moduleId = portal.createModule(req.app.locals.db, req.currentUser.id, courseId, req.body.title);
    if (!moduleId) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}`);
  } catch (error) {
    if (error.message.includes('required')) return res.redirect(`/lecturer/courses/${courseId}?error=invalid`);
    return next(error);
  }
}

function addLesson(req, res, next) {
  const courseId = parseId(req.params.courseId);
  const moduleId = parseId(req.params.moduleId);
  if (!courseId || !moduleId) return res.sendStatus(404);
  try {
    const lessonId = portal.createLesson(req.app.locals.db, req.currentUser.id, moduleId, req.body);
    if (!lessonId) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}`);
  } catch (error) {
    if (error.message.includes('required') || error.message.includes('URL')) return res.redirect(`/lecturer/courses/${courseId}?error=invalid`);
    return next(error);
  }
}

function editLesson(req, res, next) {
  const courseId = parseId(req.params.courseId);
  const lessonId = parseId(req.params.lessonId);
  if (!courseId || !lessonId) return res.sendStatus(404);
  try {
    const updated = portal.updateLesson(req.app.locals.db, req.currentUser.id, lessonId, req.body);
    if (!updated) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}`);
  } catch (error) {
    if (error.message.includes('required') || error.message.includes('URL')) return res.redirect(`/lecturer/courses/${courseId}?error=invalid`);
    return next(error);
  }
}

function addMaterial(req, res, next) {
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try {
    const materialId = portal.addMaterial(req.app.locals.db, req.currentUser.id, courseId, req.body);
    if (!materialId) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}`);
  } catch (error) {
    if (error.message.includes('required') || error.message.includes('URL')) return res.redirect(`/lecturer/courses/${courseId}?error=invalid`);
    return next(error);
  }
}

function togglePublished(req, res, next) {
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try {
    const published = req.body.action === 'publish';
    const updated = portal.setPublished(req.app.locals.db, req.currentUser.id, courseId, published);
    if (!updated) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}`);
  } catch (error) {
    return next(error);
  }
}

function addAssessmentQuestion(req,res,next){
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try{
    const questionId = assessment.createQuestion(req.app.locals.db, req.currentUser.id, courseId, req.body);
    if (!questionId) return res.sendStatus(404);
    return res.redirect(`/lecturer/courses/${courseId}?question=created`);
  } catch (error) {
    if (error.message.includes('Question') || error.message.includes('options') || error.message.includes('answer') || error.message.includes('supports up to')) {
      return res.redirect(`/lecturer/courses/${courseId}?question=invalid`);
    }
    return next(error);
  }
}

function toggleAssessmentQuestion(req, res, next) {
  const courseId = parseId(req.params.courseId);
  const questionId = parseId(req.params.questionId);
  if (!courseId || !questionId) return res.sendStatus(404);
  try {
    const current = assessment.getCourseAssessmentContent(req.app.locals.db, req.currentUser.id, courseId);
    if (!current) return res.sendStatus(404);
    const question = current.questions.find((item) => item.id === questionId);
    if (!question) return res.sendStatus(404);
    const updated = assessment.setQuestionPublished(req.app.locals.db, req.currentUser.id, courseId, questionId, !question.is_published);
    return updated ? res.redirect(`/lecturer/courses/${courseId}?question=updated`) : res.sendStatus(404);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  renderNotifications,
  markNotificationRead,
  renderDashboard,
  renderNewCourse,
  createCourse,
  renderCourse,
  addModule,
  addLesson,
  editLesson,
  addMaterial,
  togglePublished,
  addAssessmentQuestion,
  toggleAssessmentQuestion
};
