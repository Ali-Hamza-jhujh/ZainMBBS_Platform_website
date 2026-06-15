const Survey = require('../models/Survey');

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
    const currentMonth = now.toLocaleString('default', { month: 'long' });
    const currentYear = now.getFullYear();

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
    if (error.code === 11000) {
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
    const currentMonth = now.toLocaleString('default', { month: 'long' });
    const currentYear = now.getFullYear();

    const existingSurvey = await Survey.findOne({
      userId: req.user.id,
      month: currentMonth,
      year: currentYear
    });

    res.status(200).json({
      success: true,
      canSubmit: !existingSurvey,
      message: existingSurvey 
        ? 'You have already submitted a survey this month' 
        : 'You can submit a survey',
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
    const { month, year, satisfaction } = req.query;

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

    const surveys = await Survey.find(query)
      .populate('userId', 'name email role mbbsYear')
      .sort({ submittedAt: -1 });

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

    // Satisfaction breakdown
    const satisfactionStats = await Survey.aggregate([
      {
        $group: {
          _id: '$satisfaction',
          count: { $sum: 1 }
        }
      }
    ]);

    // Subject feedback breakdown
    const subjectStats = await Survey.aggregate([
      { $unwind: '$subjectFeedback' },
      {
        $group: {
          _id: '$subjectFeedback',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Average rating
    const ratingStats = await Survey.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalRatings: { $sum: 1 }
        }
      }
    ]);

    // Monthly trend
    const monthlyTrend = await Survey.aggregate([
      {
        $group: {
          _id: { month: '$month', year: '$year' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalSurveys,
        satisfactionBreakdown: satisfactionStats,
        subjectFeedback: subjectStats,
        averageRating: ratingStats[0]?.avgRating || 0,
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