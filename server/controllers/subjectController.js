const Subject = require('../models/Subject');
const Note = require('../models/Note');
const { applyNoteQueryForUser } = require('../utils/contentAccess');

// @desc    Get all subjects (optionally filtered by category / mbbsYear)
// @route   GET /api/subjects
// @access  Private
exports.getSubjects = async (req, res) => {
  try {
    const { category, mbbsYear } = req.query;

    const query = {};
    if (req.user.role === 'admin') {
      if (category) query.category = category;
      if (mbbsYear) query.mbbsYear = parseInt(mbbsYear);
    } else if (req.user.role === 'mdcat') {
      query.category = 'mdcat';
    } else if (req.user.role === 'mbbs') {
      query.category = 'mbbs';
      query.mbbsYear = req.user.mbbsYear;
    } else if (category) {
      query.category = category;
    }

    const noteFilter = applyNoteQueryForUser(req.user, category ? { category } : {});
    if (mbbsYear && req.user.role === 'admin') {
      noteFilter.mbbsYear = parseInt(mbbsYear);
    }

    if (query.category) {
      const distinctNames = await Note.distinct('subject', noteFilter);
      await Promise.all(
        distinctNames.filter(Boolean).map((name) => {
          const subjectFilter = { name, category: query.category };
          const subjectData = { name, category: query.category };
          if (query.category === 'mbbs' && query.mbbsYear) {
            subjectFilter.mbbsYear = query.mbbsYear;
            subjectData.mbbsYear = query.mbbsYear;
          }
          return Subject.findOneAndUpdate(
            subjectFilter,
            subjectData,
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        })
      );
    }

    const subjects = await Subject.find(query).sort({ name: 1 }).lean();

    const subjectsWithCount = await Promise.all(
      subjects.map(async (subject) => {
        const noteQuery = {
          category: subject.category,
          $or: [
            { subjectRef: subject._id },
            { subject: subject.name }
          ]
        };
        if (subject.category === 'mbbs' && subject.mbbsYear) {
          noteQuery.mbbsYear = subject.mbbsYear;
        }
        const count = await Note.countDocuments(noteQuery);
        return {
          _id: subject._id,
          name: subject.name,
          subject: subject.name,
          category: subject.category,
          mbbsYear: subject.mbbsYear,
          count
        };
      })
    );

    res.status(200).json({
      success: true,
      subjects: subjectsWithCount
    });
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching subjects',
      error: error.message
    });
  }
};

// @desc    Create a new subject
// @route   POST /api/subjects
// @access  Private/Admin
exports.createSubject = async (req, res) => {
  try {
    const { name, category, mbbsYear } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        success: false,
        message: 'Please provide subject name and category'
      });
    }

    if (category === 'mbbs' && !mbbsYear) {
      return res.status(400).json({
        success: false,
        message: 'Please provide MBBS year for MBBS category'
      });
    }

    const subjectData = {
      name: name.trim(),
      category,
      createdBy: req.user.id
    };

    if (category === 'mbbs') {
      subjectData.mbbsYear = parseInt(mbbsYear);
    }

    const subject = await Subject.create(subjectData);

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      subject: {
        _id: subject._id,
        name: subject.name,
        category: subject.category,
        mbbsYear: subject.mbbsYear
      }
    });
  } catch (error) {
    console.error('Create subject error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'This subject already exists for the selected category'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error creating subject',
      error: error.message
    });
  }
};
