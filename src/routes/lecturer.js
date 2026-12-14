const express = require('express');
const controller = require('../controllers/lecturerPortalController');
const { requireRole, verifyCsrfToken } = require('../middlewares/auth');

const router = express.Router();
router.use(requireRole('lecturer'));

router.get('/', controller.renderDashboard);
router.get('/notifications', controller.renderNotifications);
router.post('/notifications/:notificationId/read', verifyCsrfToken, controller.markNotificationRead);
router.get('/courses', controller.renderDashboard);
router.get('/courses/new', controller.renderNewCourse);
router.post('/courses', verifyCsrfToken, controller.createCourse);
router.get('/courses/:courseId', controller.renderCourse);
router.post('/courses/:courseId/modules', verifyCsrfToken, controller.addModule);
router.post('/courses/:courseId/modules/:moduleId/lessons', verifyCsrfToken, controller.addLesson);
router.post('/courses/:courseId/lessons/:lessonId', verifyCsrfToken, controller.editLesson);
router.post('/courses/:courseId/materials', verifyCsrfToken, controller.addMaterial);
router.post('/courses/:courseId/publish', verifyCsrfToken, controller.togglePublished);
router.post('/courses/:courseId/assessment-questions', verifyCsrfToken, controller.addAssessmentQuestion);
router.post('/courses/:courseId/assessment-questions/:questionId/toggle', verifyCsrfToken, controller.toggleAssessmentQuestion);

module.exports = router;
