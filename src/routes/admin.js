const express = require('express');
const controller = require('../controllers/adminPortalController');
const { requireRole, verifyCsrfToken } = require('../middlewares/auth');

const router = express.Router();
router.use(requireRole('admin'));

router.get('/', controller.renderDashboard);
router.get('/users', controller.renderUsers);
router.post('/users/lecturer-invitations', verifyCsrfToken, controller.createLecturerInvitation);
router.post('/users/:userId/access', verifyCsrfToken, controller.updateUserAccess);
router.get('/courses', controller.renderCourses);
router.post('/courses/:courseId/publication', verifyCsrfToken, controller.setCoursePublished);
router.get('/settings', controller.renderSettings);
router.post('/settings/:key', verifyCsrfToken, controller.updateSetting);
router.get('/audit', controller.renderAuditLogs);
router.get('/lecturer-requests', controller.renderLecturerUpgradeRequests);
router.get('/lecturer-requests/:requestId', controller.renderLecturerUpgradeRequest);
router.post('/lecturer-requests/:requestId/:decision(approve|reject)', verifyCsrfToken, controller.decideLecturerUpgradeRequest);

module.exports = router;
