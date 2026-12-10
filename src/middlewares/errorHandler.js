/**
 * Handle unmatched routes (404 Not Found).
 */
function notFoundHandler(req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      status: 'error',
      message: 'API endpoint not found'
    });
  }

  return res.status(404).render('error', {
    title: '404 — Không tìm thấy trang',
    statusCode: 404,
    heading: 'Không tìm thấy trang',
    message: 'Đường dẫn bạn truy cập không tồn tại hoặc chưa được triển khai trong giai đoạn hiện tại.'
  });
}

/**
 * Centralized Express error handler.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isProd = req.app.locals.config && req.app.locals.config.isProduction;

  if (!isProd && process.env.NODE_ENV !== 'test') {
    console.error('[StudyHub Error]', err);
  }

  if (req.path.startsWith('/api/')) {
    return res.status(statusCode).json({
      status: 'error',
      message: isProd ? 'Internal server error' : err.message
    });
  }

  return res.status(statusCode).render('error', {
    title: `${statusCode} — Lỗi hệ thống`,
    statusCode,
    heading: statusCode === 500 ? 'Đã xảy ra lỗi hệ thống' : 'Không thể xử lý yêu cầu',
    message: isProd
      ? 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.'
      : err.message || 'Đã xảy ra lỗi không xác định.'
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
