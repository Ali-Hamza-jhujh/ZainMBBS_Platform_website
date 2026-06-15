const Note = require('../models/Note');
const cloudinary = require('../config/cloudinary');

// @desc    Get all notes with filters
// @route   GET /api/notes
// @access  Private
exports.getNotes = async (req, res) => {
  try {
    const { category, subject, mbbsYear, search, page = 1, limit = 50 } = req.query;

    // Build query
    let query = {};

    if (category) {
      query.category = category;
    }

    if (subject) {
      query.subject = subject;
    }

    if (mbbsYear) {
      query.mbbsYear = parseInt(mbbsYear);
    }

    if (search) {
      // Use regex for flexible search if text index not available
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Note.countDocuments(query);

    const notes = await Note.find(query)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      count: notes.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      notes
    });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching notes',
      error: error.message
    });
  }
};

// @desc    Get single note
// @route   GET /api/notes/:id
// @access  Private
exports.getNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate('uploadedBy', 'name email');

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    // Increment views
    note.views += 1;
    await note.save();

    res.status(200).json({
      success: true,
      note
    });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching note',
      error: error.message
    });
  }
};

// @desc    Get subjects by category
// @route   GET /api/notes/subjects/:category
// @access  Private
exports.getSubjects = async (req, res) => {
  try {
    const { category } = req.params;
    const { mbbsYear } = req.query;

    let query = { category };
    if (mbbsYear) {
      query.mbbsYear = parseInt(mbbsYear);
    }

    const subjects = await Note.distinct('subject', query);

    // Get count for each subject
    const subjectsWithCount = await Promise.all(
      subjects.map(async (subject) => {
        const count = await Note.countDocuments({ ...query, subject });
        return { subject, count };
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

// @desc    Upload note (Admin only)
// @route   POST /api/notes
// @access  Private/Admin
exports.uploadNote = async (req, res) => {
  try {
    const { title, subject, category, mbbsYear, description } = req.body;

    // Validation
    if (!title || !subject || !category) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, subject, and category'
      });
    }

    if (category === 'mbbs' && !mbbsYear) {
      return res.status(400).json({
        success: false,
        message: 'Please provide MBBS year for MBBS category'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF file'
      });
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'medprep-notes',
      resource_type: 'raw',
      format: 'pdf'
    });

    // Create note
    const noteData = {
      title,
      subject,
      category,
      description,
      fileUrl: result.secure_url,
      filePublicId: result.public_id,
      fileSize: result.bytes,
      uploadedBy: req.user.id
    };

    if (category === 'mbbs') {
      noteData.mbbsYear = parseInt(mbbsYear);
    }

    const note = await Note.create(noteData);

    res.status(201).json({
      success: true,
      message: 'Note uploaded successfully',
      note
    });
  } catch (error) {
    console.error('Upload note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error uploading note',
      error: error.message
    });
  }
};

// @desc    Delete note (Admin only)
// @route   DELETE /api/notes/:id
// @access  Private/Admin
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    // Delete from Cloudinary
    await cloudinary.uploader.destroy(note.filePublicId, {
      resource_type: 'raw'
    });

    await note.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting note',
      error: error.message
    });
  }
};