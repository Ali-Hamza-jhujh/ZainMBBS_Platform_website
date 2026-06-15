const User = require('../models/User');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Survey = require('../models/Survey');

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
      filteredResults = filteredResults.filter(r => r.quizId.category === category);
    }

    if (subject) {
      filteredResults = filteredResults.filter(r => r.quizId.subject === subject);
    }

    if (mbbsYear) {
      filteredResults = filteredResults.filter(r => r.quizId.mbbsYear === parseInt(mbbsYear));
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