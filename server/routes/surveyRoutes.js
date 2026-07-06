const express = require('express');
const router = express.Router();
const {
  submitSurvey,
  checkSurveyEligibility,
  getAllSurveys,
  getSurveyStats,
  deleteSurvey,
  getPublishedReports,
  getPublishedReport,
  publishSurveyReport,
  getAdminReports,
  getSurveySettings,
  updateSurveySettings,
  getSurveyConfig,
  upsertSurveyConfig,
  publishMonthlySurvey
} = require('../controllers/surveyController');
const { protect, authorize } = require('../middleware/auth');

// Student routes
router.post('/submit', protect, submitSurvey);
router.get('/check', protect, checkSurveyEligibility);
router.get('/reports', protect, getPublishedReports);
router.get('/reports/:id', protect, getPublishedReport);

// Admin routes
router.get('/settings', protect, authorize('admin'), getSurveySettings);
router.put('/settings', protect, authorize('admin'), updateSurveySettings);
router.get('/config', protect, authorize('admin'), getSurveyConfig);
router.put('/config', protect, authorize('admin'), upsertSurveyConfig);
router.post('/config/publish', protect, authorize('admin'), publishMonthlySurvey);
router.get('/reports/admin/all', protect, authorize('admin'), getAdminReports);
router.post('/reports/publish', protect, authorize('admin'), publishSurveyReport);
router.get('/all', protect, authorize('admin'), getAllSurveys);
router.get('/stats', protect, authorize('admin'), getSurveyStats);
router.delete('/:id', protect, authorize('admin'), deleteSurvey);

module.exports = router;
