const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { sendTestEmail } = require('../utils/testEmailService');
const {
  getUserCount,
  getAllStudents,
  deleteStudent,
  getAllResults,
  getDashboardStats,
  updateResult,
  deleteResult
} = require('../controllers/adminController');

// @desc    Test email service
// @route   POST /api/admin/test-email
// @access  Private/Admin
router.post('/test-email', protect, authorize('admin'), async (req, res) => {
  try {
    const result = await sendTestEmail();
    
    if (result) {
      res.status(200).json({
        success: true,
        message: 'Test email sent successfully. Check your inbox.'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send test email. Check server logs.'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending test email',
      error: error.message
    });
  }
});

// @desc    Trigger quiz reminder manually (for testing)
// @route   POST /api/admin/trigger-quiz-reminders
// @access  Private/Admin
router.post('/trigger-quiz-reminders', protect, authorize('admin'), async (req, res) => {
  try {
    const Quiz = require('../models/Quiz');
    const User = require('../models/User');
    const { sendBulkEmails } = require('../utils/emailService');

    const now = new Date();
    const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const startOfDay = new Date(twoDaysFromNow.setHours(0, 0, 0, 0));
    const endOfDay = new Date(twoDaysFromNow.setHours(23, 59, 59, 999));

    const upcomingQuizzes = await Quiz.find({
      scheduledDate: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      isActive: true
    });

    if (upcomingQuizzes.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No quizzes scheduled for 2 days from now',
        count: 0
      });
    }

    let totalEmailsSent = 0;

    for (const quiz of upcomingQuizzes) {
      let recipients = [];

      if (quiz.category === 'mdcat') {
        recipients = await User.find({ role: 'mdcat', isVerified: true }).select('name email');
      } else if (quiz.category === 'mbbs') {
        recipients = await User.find({ role: 'mbbs', mbbsYear: quiz.mbbsYear, isVerified: true }).select('name email');
      }

      if (recipients.length > 0) {
        const subject = `Reminder: ${quiz.title} in 2 days`;
        const htmlTemplate = (recipient) => `<p>Hi ${recipient.name}, reminder for ${quiz.title}</p>`;
        await sendBulkEmails(recipients, subject, htmlTemplate);
        totalEmailsSent += recipients.length;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Quiz reminders triggered successfully',
      quizzesFound: upcomingQuizzes.length,
      emailsSent: totalEmailsSent
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error triggering quiz reminders',
      error: error.message
    });
  }
});

// User management routes
router.get('/dashboard-stats', protect, authorize('admin'), getDashboardStats);
router.get('/users/count', protect, authorize('admin'), getUserCount);
router.get('/students', protect, authorize('admin'), getAllStudents);
router.delete('/students/:id', protect, authorize('admin'), deleteStudent);

// Results routes
router.get('/results', protect, authorize('admin'), getAllResults);
router.put('/results/:id', protect, authorize('admin'), updateResult);
router.delete('/results/:id', protect, authorize('admin'), deleteResult);

module.exports = router;