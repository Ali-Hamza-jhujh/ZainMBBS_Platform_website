const User = require('../models/User');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Survey = require('../models/Survey');
const { getQuizLiveStatus } = require('../utils/contentAccess');
const { recalculateRanksForQuiz } = require('../utils/quizRankUtils');

// @desc    Get user count
// @route   GET /api/admin/users/count
// @access  Private/Admin
exports.getUserCount = async (req, res) => {
  try {
    const count = await User.countDocuments({ role: { $ne: 'admin' } });
    
    res.status(200).json({
      success: true,
      count
    });
  } catch (error) {
    console.error('Get user count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user count',
      error: error.message
    });
  }
};

// @desc    Get all students
// @route   GET /api/admin/students
// @access  Private/Admin
exports.getAllStudents = async (req, res) => {
  try {
    const { search, role, mbbsYear } = req.query;

    let query = { role: { $ne: 'admin' } };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (role) {
      query.role = role;
    }

    if (mbbsYear) {
      query.mbbsYear = parseInt(mbbsYear);
    }

    const students = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching students',
      error: error.message
    });
  }
};

// @desc    Delete student
// @route   DELETE /api/admin/students/:id
// @access  Private/Admin
exports.deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    if (student.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete admin user'
      });
    }

    await student.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting student',
      error: error.message
    });
  }
};

// @desc    Get admin dashboard stats
// @route   GET /api/admin/dashboard-stats
// @access  Private/Admin
exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalStudents,
      mdcatStudents,
      mbbsStudents,
      notesUploaded,
      quizzesScheduled,
      totalSubmissions,
      totalSurveys
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'mdcat' }),
      User.countDocuments({ role: 'mbbs' }),
      Note.countDocuments(),
      Quiz.countDocuments({ isActive: true }),
      QuizResult.countDocuments(),
      Survey.countDocuments()
    ]);

    const surveyByCategory = await Survey.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $group: {
          _id: '$user.role',
          count: { $sum: 1 }
        }
      }
    ]);

    const surveyByMbbsYear = await Survey.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      { $match: { 'user.role': 'mbbs' } },
      {
        $group: {
          _id: '$user.mbbsYear',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const quizzes = await Quiz.find({ isActive: true })
      .select('title category mbbsYear subject scheduledDate durationMinutes')
      .sort({ scheduledDate: -1 })
      .lean();

    const quizzesWithStatus = quizzes.map((quiz) => {
      const { status, start, end } = getQuizLiveStatus(quiz);
      return { ...quiz, quizStatus: status, windowStart: start, windowEnd: end };
    });

    const categoryMap = {};
    surveyByCategory.forEach((item) => {
      categoryMap[item._id] = item.count;
    });

    const mbbsYearMap = {};
    surveyByMbbsYear.forEach((item) => {
      mbbsYearMap[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        mdcatStudents,
        mbbsStudents,
        notesUploaded,
        quizzesScheduled,
        totalSubmissions,
        totalSurveys,
        mdcatSurveys: categoryMap.mdcat || 0,
        mbbsSurveys: categoryMap.mbbs || 0,
        mbbsSurveysByYear: mbbsYearMap,
        scheduledQuizzes: quizzesWithStatus
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard stats',
      error: error.message
    });
  }
};

// @desc    Get all quiz results
// @route   GET /api/admin/results
// @access  Private/Admin
exports.getAllResults = async (req, res) => {
  try {
    const { category, subject, mbbsYear } = req.query;

    const results = await QuizResult.find()
      .populate('userId', 'name email role mbbsYear')
      .populate('quizId', 'title subject category mbbsYear')
      .sort({ submittedAt: -1 });

    // Filter results
    let filteredResults = results;

    if (category) {
      filteredResults = filteredResults.filter(
        (r) =>
          r.quizId?.category === category &&
          r.userId?.role === category
      );
    }

    if (subject) {
      filteredResults = filteredResults.filter((r) => r.quizId?.subject === subject);
    }

    if (mbbsYear) {
      const year = parseInt(mbbsYear);
      filteredResults = filteredResults.filter(
        (r) => r.quizId?.mbbsYear === year && r.userId?.mbbsYear === year
      );
    }

    res.status(200).json({
      success: true,
      count: filteredResults.length,
      results: filteredResults
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching results',
      error: error.message
    });
  }
};

// @desc    Update quiz result (Admin only)
// @route   PUT /api/admin/results/:id
// @access  Private/Admin
exports.updateResult = async (req, res) => {
  try {
    const { score, correctAnswers, wrongAnswers, isPassed } = req.body;
    const result = await QuizResult.findById(req.params.id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    if (score !== undefined) result.score = Math.min(100, Math.max(0, score));
    if (correctAnswers !== undefined) result.correctAnswers = correctAnswers;
    if (wrongAnswers !== undefined) result.wrongAnswers = wrongAnswers;
    if (isPassed !== undefined) result.isPassed = isPassed;

    await result.save();
    await recalculateRanksForQuiz(result.quizId);

    res.status(200).json({
      success: true,
      message: 'Result updated successfully',
      result
    });
  } catch (error) {
    console.error('Update result error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating result',
      error: error.message
    });
  }
};

// @desc    Delete quiz result (Admin only)
// @route   DELETE /api/admin/results/:id
// @access  Private/Admin
exports.deleteResult = async (req, res) => {
  try {
    const result = await QuizResult.findById(req.params.id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    const quizId = result.quizId;
    await result.deleteOne();
    await recalculateRanksForQuiz(quizId);

    res.status(200).json({
      success: true,
      message: 'Result deleted successfully'
    });
  } catch (error) {
    console.error('Delete result error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting result',
      error: error.message
    });
  }
};