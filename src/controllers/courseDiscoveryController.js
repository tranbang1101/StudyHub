const discovery = require('../services/courseDiscoveryService');

function renderDiscovery(req, res) {
  const viewData = {
    title: 'Khám phá khóa học miễn phí — StudyHub',
    metaDescription: 'Tìm kiếm kiến thức mới và xây dựng hành trình học tập phù hợp với mục tiêu của bạn.',
    buildDiscoveryUrl: discovery.buildDiscoveryUrl,
    errorMessage: '',
    retryUrl: req.originalUrl
  };

  try {
    return res.render('public/courses', {
      ...viewData,
      ...discovery.getCourses(req.app.locals.db, req.query)
    });
  } catch (error) {
    const validationError = error instanceof discovery.CourseDiscoveryValidationError;
    return res.status(validationError ? 400 : 503).render('public/courses', {
      ...viewData,
      ...discovery.emptyDiscoveryResult(),
      errorMessage: validationError
        ? error.message
        : 'Chưa thể tải danh sách khóa học lúc này. Vui lòng thử lại.',
      retryUrl: validationError ? '/courses' : req.originalUrl
    });
  }
}

module.exports = { renderDiscovery };
