const Survey = require('../models/Survey');
const SurveyReport = require('../models/SurveyReport');
const User = require('../models/User');
const prisma = require('../lib/prisma');
const {
  DEFAULT_SURVEY_QUESTIONS,
  getMonthYear,
  getLastDayOfMonth,
  resolveSurveyQuestions
} = require('../utils/defaultSurveyQuestions');
const { buildSurveyReportPublishedEmail } = require('../utils/surveyEmailTemplates');
const { sendBulkEmails } = require('../utils/emailService');
const { runSurveyReminders, getOrCreateSettings } = require('../jobs/surveyReminderCron');

// @desc    Submit survey
// @route   POST /api/survey/submit
// @access  Private
exports.submitSurvey = async (req, res) => {
  try {
    const { satisfaction, subjectFeedback, suggestions, rating, wouldRecommend } = req.body;

    // Validation
    if (!satisfaction) {
      return res.status(400).json({
        success: false,
        message: 'Please provide satisfaction level'
      });
    }

    const validSatisfactionLevels = ['Very satisfied', 'Satisfied', 'Neutral', 'Unsatisfied'];
    if (!validSatisfactionLevels.includes(satisfaction)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid satisfaction level'
      });
    }

    // Check if user already submitted this month
    const now = new Date();
    const { month: currentMonth, year: currentYear } = getMonthYear(now);

    const config = await prisma.surveyConfig.findUnique({
      where: { month_year: { month: currentMonth, year: currentYear } }
    });

    const settings = await getOrCreateSettings();
    const today = now.getDate();
    const isOpen =
      Boolean(config?.isPublished) &&
      today >= (config?.publishDay || settings.defaultPublishDay) &&
      today <= getLastDayOfMonth(currentYear, currentMonth);

    if (!isOpen) {
      return res.status(403).json({
        success: false,
        message: 'The monthly survey is not open for submissions right now.'
      });
    }

    const existingSurvey = await Survey.findOne({
      userId: req.user.id,
      month: currentMonth,
      year: currentYear
    });

    if (existingSurvey) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a survey this month. Please try again next month.'
      });
    }

    // Create survey
    const survey = await Survey.create({
      userId: req.user.id,
      satisfaction,
      subjectFeedback: subjectFeedback || [],
      suggestions: suggestions || '',
      rating: rating || null,
      wouldRecommend: wouldRecommend || null
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Your survey has been submitted successfully.',
      survey
    });
  } catch (error) {
    console.error('Submit survey error:', error);
    
    // Handle duplicate submission error
    if (error.code === 11000 || error.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a survey this month.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error submitting survey',
      error: error.message
    });
  }
};

// @desc    Check if user can submit survey
// @route   GET /api/survey/check
// @access  Private
exports.checkSurveyEligibility = async (req, res) => {
  try {
    const now = new Date();
    const { month: currentMonth, year: currentYear } = getMonthYear(now);

    const existingSurvey = await Survey.findOne({
      userId: req.user.id,
      month: currentMonth,
      year: currentYear
    });

    const config = await prisma.surveyConfig.findUnique({
      where: { month_year: { month: currentMonth, year: currentYear } }
    });

    const settings = await getOrCreateSettings();
    const today = now.getDate();
    const isOpen =
      Boolean(config?.isPublished) &&
      today >= (config?.publishDay || settings.defaultPublishDay) &&
      today <= getLastDayOfMonth(currentYear, currentMonth);

    const daysLeft = isOpen ? getLastDayOfMonth(currentYear, currentMonth) - today : 0;

    res.status(200).json({
      success: true,
      canSubmit: !existingSurvey && isOpen,
      isOpen,
      hasSubmitted: Boolean(existingSurvey),
      showReminder: !existingSurvey && isOpen,
      month: currentMonth,
      year: currentYear,
      daysLeft,
      config: isOpen
        ? {
            title: config?.title || `${currentMonth} Student Feedback`,
            welcomeMessage: config?.welcomeMessage || '',
            questions: resolveSurveyQuestions(config)
          }
        : null,
      message: existingSurvey
        ? 'You have already submitted a survey this month'
        : isOpen
        ? 'You can submit a survey'
        : 'The monthly survey is not open yet or has closed for this month',
      lastSubmission: existingSurvey ? existingSurvey.submittedAt : null
    });
  } catch (error) {
    console.error('Check survey error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error checking survey eligibility',
      error: error.message
    });
  }
};

// @desc    Get all surveys (Admin only)
// @route   GET /api/survey/all
// @access  Private/Admin
exports.getAllSurveys = async (req, res) => {
  try {
    const { month, year, satisfaction, role, mbbsYear } = req.query;

    let query = {};

    if (month) {
      query.month = month;
    }

    if (year) {
      query.year = parseInt(year);
    }

    if (satisfaction) {
      query.satisfaction = satisfaction;
    }

    let surveys = await Survey.find(query)
      .populate('userId', 'name email role mbbsYear')
      .sort({ submittedAt: -1 });

    if (role) {
      surveys = surveys.filter((s) => s.userId?.role === role);
    }

    if (mbbsYear) {
      surveys = surveys.filter(
        (s) => s.userId?.role === 'mbbs' && s.userId?.mbbsYear === parseInt(mbbsYear)
      );
    }

    res.status(200).json({
      success: true,
      count: surveys.length,
      surveys
    });
  } catch (error) {
    console.error('Get surveys error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching surveys',
      error: error.message
    });
  }
};

// @desc    Get survey statistics (Admin only)
// @route   GET /api/survey/stats
// @access  Private/Admin
exports.getSurveyStats = async (req, res) => {
  try {
    const totalSurveys = await Survey.countDocuments();

    // Fetch every survey with its related user joined in directly via Prisma.
    // (Survey.aggregate()'s $lookup branch returns pre-grouped counts, not
    // raw rows with .user attached, so it can't be reused for this — we need
    // the raw per-survey + user shape here to compute several different
    // breakdowns from the same dataset.)
    const rawSurveys = await prisma.survey.findMany({
      include: {
        user: {
          select: { role: true, mbbsYear: true }
        }
      }
    });

    // Guard against any survey whose user was deleted (FK is onDelete: Cascade
    // in schema, so this shouldn't normally happen, but cheap to guard anyway).
    const surveysWithUsers = rawSurveys.filter((s) => s.user);

    const mdcatSurveys = surveysWithUsers.filter((s) => s.user.role === 'mdcat').length;
    const mbbsSurveys = surveysWithUsers.filter((s) => s.user.role === 'mbbs').length;

    const mbbsByYear = {};
    surveysWithUsers
      .filter((s) => s.user.role === 'mbbs')
      .forEach((s) => {
        const year = s.user.mbbsYear;
        mbbsByYear[year] = (mbbsByYear[year] || 0) + 1;
      });

    // Satisfaction breakdown — DB stores "Very_satisfied", display wants "Very satisfied"
    const SATISFACTION_FROM_DB = {
      Very_satisfied: 'Very satisfied',
      Satisfied: 'Satisfied',
      Neutral: 'Neutral',
      Unsatisfied: 'Unsatisfied'
    };

    const satisfactionCounts = {};
    surveysWithUsers.forEach((s) => {
      const label = SATISFACTION_FROM_DB[s.satisfaction] || s.satisfaction;
      satisfactionCounts[label] = (satisfactionCounts[label] || 0) + 1;
    });
    const satisfactionStats = Object.entries(satisfactionCounts).map(([level, count]) => ({
      _id: level,
      count
    }));

    const mdcatSatisfaction = surveysWithUsers
      .filter((s) => s.user.role === 'mdcat')
      .reduce((acc, s) => {
        const label = SATISFACTION_FROM_DB[s.satisfaction] || s.satisfaction;
        acc[label] = (acc[label] || 0) + 1;
        return acc;
      }, {});

    const mbbsSatisfaction = surveysWithUsers
      .filter((s) => s.user.role === 'mbbs')
      .reduce((acc, s) => {
        const label = SATISFACTION_FROM_DB[s.satisfaction] || s.satisfaction;
        acc[label] = (acc[label] || 0) + 1;
        return acc;
      }, {});

    // Subject feedback breakdown — subjectFeedback is a String[] on each survey
    const subjectCounts = {};
    surveysWithUsers.forEach((s) => {
      (s.subjectFeedback || []).forEach((subject) => {
        subjectCounts[subject] = (subjectCounts[subject] || 0) + 1;
      });
    });
    const subjectStats = Object.entries(subjectCounts)
      .map(([subject, count]) => ({ _id: subject, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Average rating across surveys that have one
    const ratedSurveys = surveysWithUsers.filter((s) => s.rating !== null && s.rating !== undefined);
    const avgRating =
      ratedSurveys.length > 0
        ? ratedSurveys.reduce((sum, s) => sum + s.rating, 0) / ratedSurveys.length
        : 0;

    // Monthly trend — most recent 12 month/year buckets
    const monthlyCounts = {};
    surveysWithUsers.forEach((s) => {
      const key = `${s.year}-${s.month}`;
      if (!monthlyCounts[key]) {
        monthlyCounts[key] = { month: s.month, year: s.year, count: 0 };
      }
      monthlyCounts[key].count += 1;
    });
    const monthlyTrend = Object.values(monthlyCounts)
      .sort((a, b) => b.year - a.year || b.month.localeCompare(a.month))
      .slice(0, 12)
      .map((m) => ({ _id: { month: m.month, year: m.year }, count: m.count }));

    const mdcatStudents = await User.countDocuments({ role: 'mdcat' });
    const mbbsStudents = await User.countDocuments({ role: 'mbbs' });

    res.status(200).json({
      success: true,
      stats: {
        totalSurveys,
        mdcatSurveys,
        mbbsSurveys,
        mbbsByYear,
        mdcatStudents,
        mbbsStudents,
        mdcatParticipationRate: mdcatStudents > 0 ? Math.round((mdcatSurveys / mdcatStudents) * 100) : 0,
        mbbsParticipationRate: mbbsStudents > 0 ? Math.round((mbbsSurveys / mbbsStudents) * 100) : 0,
        satisfactionBreakdown: satisfactionStats,
        mdcatSatisfaction: Object.entries(mdcatSatisfaction).map(([level, count]) => ({ _id: level, count })),
        mbbsSatisfaction: Object.entries(mbbsSatisfaction).map(([level, count]) => ({ _id: level, count })),
        subjectFeedback: subjectStats,
        averageRating: avgRating,
        monthlyTrend
      }
    });
  } catch (error) {
    console.error('Get survey stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching survey statistics',
      error: error.message
    });
  }
};

// @desc    Delete survey (Admin only)
// @route   DELETE /api/survey/:id
// @access  Private/Admin
exports.deleteSurvey = async (req, res) => {
  try {
    const survey = await Survey.findById(req.params.id);

    if (!survey) {
      return res.status(404).json({
        success: false,
        message: 'Survey not found'
      });
    }

    await survey.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Survey deleted successfully'
    });
  } catch (error) {
    console.error('Delete survey error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting survey',
      error: error.message
    });
  }
};

// @desc    Get published survey reports (Students)
// @route   GET /api/survey/reports
// @access  Private
exports.getPublishedReports = async (req, res) => {
  try {
    const reports = await SurveyReport.find({ isPublished: true })
      .sort({ year: -1, publishedAt: -1 })
      .select('-publishedBy')
      .lean();

    res.status(200).json({ success: true, count: reports.length, reports });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error fetching survey reports',
      error: error.message
    });
  }
};

// @desc    Get single published report
// @route   GET /api/survey/reports/:id
// @access  Private
exports.getPublishedReport = async (req, res) => {
  try {
    const report = await SurveyReport.findOne({
      _id: req.params.id,
      isPublished: true
    }).lean();

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found or not yet published'
      });
    }

    res.status(200).json({ success: true, report });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error fetching report',
      error: error.message
    });
  }
};

// @desc    Generate & publish monthly survey report (Admin)
// @route   POST /api/survey/reports/publish
// @access  Private/Admin
exports.publishSurveyReport = async (req, res) => {
  try {
    const { month, year, title, summary } = req.body;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: 'Please provide month and year'
      });
    }

    const reportYear = parseInt(year, 10);
    const surveys = await Survey.find({ month, year: reportYear })
      .populate('userId', 'name email role mbbsYear');

    const satisfactionCounts = {};
    surveys.forEach((s) => {
      satisfactionCounts[s.satisfaction] = (satisfactionCounts[s.satisfaction] || 0) + 1;
    });

    const stats = {
      totalResponses: surveys.length,
      satisfactionBreakdown: satisfactionCounts,
      mdcatCount: surveys.filter((s) => s.userId?.role === 'mdcat').length,
      mbbsCount: surveys.filter((s) => s.userId?.role === 'mbbs').length
    };

    const report = await SurveyReport.findOneAndUpdate(
      { month, year: reportYear },
      {
        month,
        year: reportYear,
        title: title || `${month} ${reportYear} Survey Summary`,
        summary: summary || '',
        stats,
        isPublished: true,
        publishedAt: new Date(),
        publishedBy: req.user.id
      },
      { upsert: true, new: true }
    );

    const { createBulkNotifications } = require('../utils/notificationService');
    const students = await User.find({ role: { $in: ['mdcat', 'mbbs'] }, isVerified: true }).select('_id name email');
    await createBulkNotifications(
      students.map((s) => s._id),
      {
        subject: `Survey Results Published: ${report.title}`,
        preview: summary || `View the ${month} ${reportYear} survey summary on your dashboard.`,
        type: 'survey',
        link: `${process.env.CLIENT_URL}/survey/dashboard`,
        mailtoSubject: `Survey Results Published: ${report.title}`
      }
    );

    const emailSubject = `📊 Survey Results Published — ${report.title}`;
    await sendBulkEmails(students, emailSubject, (recipient) =>
      buildSurveyReportPublishedEmail({ recipient, report })
    );

    res.status(200).json({
      success: true,
      message: 'Survey report published successfully',
      report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error publishing report',
      error: error.message
    });
  }
};

// @desc    Get all reports including drafts (Admin)
// @route   GET /api/survey/reports/admin
// @access  Private/Admin
exports.getAdminReports = async (req, res) => {
  try {
    const reports = await SurveyReport.find().sort({ year: -1, createdAt: -1 }).lean();
    res.status(200).json({ success: true, count: reports.length, reports });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error fetching reports',
      error: error.message
    });
  }
};

// @desc    Get survey settings (Admin)
// @route   GET /api/survey/settings
// @access  Private/Admin
exports.getSurveySettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching survey settings' });
  }
};

// @desc    Update survey settings (Admin)
// @route   PUT /api/survey/settings
// @access  Private/Admin
exports.updateSurveySettings = async (req, res) => {
  try {
    const { autoMonthly, defaultPublishDay } = req.body;
    const day = parseInt(defaultPublishDay, 10);

    if (defaultPublishDay !== undefined && (Number.isNaN(day) || day < 1 || day > 28)) {
      return res.status(400).json({
        success: false,
        message: 'Publish day must be between 1 and 28'
      });
    }

    const settings = await prisma.surveySettings.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        autoMonthly: autoMonthly !== false,
        defaultPublishDay: day || 1
      },
      update: {
        ...(autoMonthly !== undefined ? { autoMonthly: Boolean(autoMonthly) } : {}),
        ...(defaultPublishDay !== undefined ? { defaultPublishDay: day } : {})
      }
    });

    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error updating survey settings' });
  }
};

// @desc    Get monthly survey config (Admin)
// @route   GET /api/survey/config
// @access  Private/Admin
exports.getSurveyConfig = async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const targetMonth = month || getMonthYear(now).month;
    const targetYear = year ? parseInt(year, 10) : getMonthYear(now).year;

    let config = await prisma.surveyConfig.findUnique({
      where: { month_year: { month: targetMonth, year: targetYear } }
    });

    const settings = await getOrCreateSettings();

    res.status(200).json({
      success: true,
      config,
      settings,
      defaultQuestions: DEFAULT_SURVEY_QUESTIONS,
      resolvedQuestions: resolveSurveyQuestions(config)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching survey config' });
  }
};

// @desc    Save monthly survey config (Admin)
// @route   PUT /api/survey/config
// @access  Private/Admin
exports.upsertSurveyConfig = async (req, res) => {
  try {
    const {
      month,
      year,
      title,
      welcomeMessage,
      publishDay,
      useCustomQuestions,
      customQuestions
    } = req.body;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'Month and year are required' });
    }

    const reportYear = parseInt(year, 10);
    const day = publishDay !== undefined ? parseInt(publishDay, 10) : 1;

    if (Number.isNaN(day) || day < 1 || day > 28) {
      return res.status(400).json({ success: false, message: 'Publish day must be between 1 and 28' });
    }

    if (useCustomQuestions && (!Array.isArray(customQuestions) || customQuestions.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide custom questions or disable custom mode'
      });
    }

    const config = await prisma.surveyConfig.upsert({
      where: { month_year: { month, year: reportYear } },
      create: {
        month,
        year: reportYear,
        title: title || `${month} ${reportYear} Student Feedback Survey`,
        welcomeMessage: welcomeMessage || '',
        publishDay: day,
        useCustomQuestions: Boolean(useCustomQuestions),
        customQuestions: useCustomQuestions ? customQuestions : null,
        createdById: req.user.id
      },
      update: {
        title: title || undefined,
        welcomeMessage: welcomeMessage ?? undefined,
        publishDay: day,
        useCustomQuestions: useCustomQuestions !== undefined ? Boolean(useCustomQuestions) : undefined,
        customQuestions: useCustomQuestions ? customQuestions : useCustomQuestions === false ? null : undefined
      }
    });

    res.status(200).json({ success: true, message: 'Survey configuration saved', config });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error saving survey config' });
  }
};

// @desc    Publish monthly survey to students (Admin)
// @route   POST /api/survey/config/publish
// @access  Private/Admin
exports.publishMonthlySurvey = async (req, res) => {
  try {
    const { month, year } = req.body;
    const now = new Date();
    const targetMonth = month || getMonthYear(now).month;
    const targetYear = year ? parseInt(year, 10) : getMonthYear(now).year;

    let config = await prisma.surveyConfig.findUnique({
      where: { month_year: { month: targetMonth, year: targetYear } }
    });

    if (!config) {
      const settings = await getOrCreateSettings();
      config = await prisma.surveyConfig.create({
        data: {
          month: targetMonth,
          year: targetYear,
          publishDay: settings.defaultPublishDay,
          title: `${targetMonth} ${targetYear} Student Feedback Survey`,
          welcomeMessage:
            'Share how MedPrep Pakistan is helping your preparation. Your feedback improves notes, books, and quizzes for everyone.',
          isPublished: true,
          publishedAt: new Date(),
          createdById: req.user.id
        }
      });
    } else {
      config = await prisma.surveyConfig.update({
        where: { id: config.id },
        data: { isPublished: true, publishedAt: new Date() }
      });
    }

    await runSurveyReminders();

    res.status(200).json({
      success: true,
      message: `Survey published for ${targetMonth} ${targetYear}. Initial reminder emails are being sent.`,
      config
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error publishing survey' });
  }
};