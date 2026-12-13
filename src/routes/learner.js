const express = require('express');
const learnerPortalController = require('../controllers/learnerPortalController');
const assessmentRoutes = require('./assessment');
const { requireRole, verifyCsrfToken } = require('../middlewares/auth');

const router = express.Router();
router.use(requireRole('learner'));

router.get('/', learnerPortalController.renderDashboard);
router.use('/assessment', assessmentRoutes);
router.get('/courses', learnerPortalController.renderCourses);
router.post('/courses/:slug/enroll', verifyCsrfToken, learnerPortalController.enrollCourse);
router.get('/courses/:slug', learnerPortalController.renderCourse);
router.get('/courses/:slug/lessons/:lessonId', learnerPortalController.renderLesson);
router.post('/courses/:slug/lessons/:lessonId/complete', verifyCsrfToken, learnerPortalController.completeLesson);
router.post('/materials/:materialId/save', verifyCsrfToken, learnerPortalController.saveMaterial);
router.get('/library', learnerPortalController.renderLibrary);
router.post('/library/:itemId/remove', verifyCsrfToken, learnerPortalController.removeLibraryItem);
router.get('/groups', learnerPortalController.renderGroups);
router.post('/groups/:slug/join', verifyCsrfToken, learnerPortalController.joinGroup);
router.get('/notifications', learnerPortalController.renderNotifications);
router.post('/notifications/:notificationId/read', verifyCsrfToken, learnerPortalController.markNotificationRead);

module.exports = router;
