const Note = require('../models/Note');
const Subject = require('../models/Subject');
const fs = require('fs');
const {
  canAccessNote,
  applyNoteQueryForUser,
  sanitizeNote
} = require('../utils/contentAccess');
const { uploadFile, getFileStream, deleteObject } = require('../lib/driveStorage');

const MIME_TO_FILE_TYPE = {
  'application/pdf': 'pdf',
  'application/epub+zip': 'epub',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image'
};

const fetchFileStream = async (note) => {
  if (!note.filePublicId || !note.category) {
    throw new Error('File metadata is incomplete');
  }

  return getFileStream({
    category: note.category,
    key: note.filePublicId
  });
};

exports.getNotes = async (req, res) => {
  try {
    const { category, subject, mbbsYear, search, page = 1, limit = 50 } = req.query;

    let query = applyNoteQueryForUser(req.user, {});

    if (category && req.user.role === 'admin') {
      query.category = category;
    }

    if (subject) {
      query.subject = subject;
    }

    if (mbbsYear && req.user.role === 'admin') {
      query.mbbsYear = parseInt(mbbsYear);
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Note.countDocuments(query);

    const notes = await Note.find(query)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const notesList = Array.isArray(notes) ? notes : notes ? [notes] : [];

    res.status(200).json({
      success: true,
      count: notesList.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      notes: notesList.map((note) => sanitizeNote(note, req.user))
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

exports.getNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id).populate('uploadedBy', 'name email');

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    if (!canAccessNote(req.user, note)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this resource'
      });
    }

    note.views += 1;
    await note.save();

    res.status(200).json({
      success: true,
      note: sanitizeNote(note.toObject(), req.user)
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

exports.getSubjects = async (req, res) => {
  try {
    const { category } = req.params;
    const { mbbsYear } = req.query;

    const query = { category };
    if (mbbsYear) {
      query.mbbsYear = parseInt(mbbsYear);
    }

    const subjects = await Subject.find(query).sort({ name: 1 }).lean();

    const subjectsWithCount = await Promise.all(
      subjects.map(async (subject) => {
        const noteQuery = {
          category: subject.category,
          $or: [{ subjectRef: subject._id }, { subject: subject.name }]
        };
        if (subject.category === 'mbbs' && subject.mbbsYear) {
          noteQuery.mbbsYear = subject.mbbsYear;
        }
        const count = await Note.countDocuments(noteQuery);
        return { subject: subject.name, name: subject.name, _id: subject._id, count };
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

exports.uploadNote = async (req, res) => {
  try {
    const { title, subject, subjectId, category, mbbsYear, description } = req.body;

    if (!title || !category) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title and category'
      });
    }

    if (!['mdcat', 'mbbs'].includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Category must be either mdcat or mbbs'
      });
    }

    if (!subjectId && !subject) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a subject'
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
        message: 'Please upload a file'
      });
    }

    const mimeType = req.file.mimetype;
    const fileType = MIME_TO_FILE_TYPE[mimeType] || 'other';

    let subjectDoc = null;
    let resolvedSubjectName = subject;

    if (subjectId) {
      subjectDoc = await Subject.findById(subjectId);
      if (!subjectDoc) {
        return res.status(400).json({
          success: false,
          message: 'Selected subject not found'
        });
      }
      if (subjectDoc.category !== category) {
        return res.status(400).json({
          success: false,
          message: 'Subject category does not match selected category'
        });
      }
      if (category === 'mbbs' && subjectDoc.mbbsYear !== parseInt(mbbsYear)) {
        return res.status(400).json({
          success: false,
          message: 'Subject MBBS year does not match selected year'
        });
      }
      resolvedSubjectName = subjectDoc.name;
    } else {
      const subjectQuery = { name: subject.trim(), category };
      if (category === 'mbbs') {
        subjectQuery.mbbsYear = parseInt(mbbsYear);
      }
      subjectDoc = await Subject.findOne(subjectQuery);
      if (!subjectDoc) {
        return res.status(400).json({
          success: false,
          message: 'Subject not found. Please create the subject first or select from the list.'
        });
      }
      resolvedSubjectName = subjectDoc.name;
    }

    const uploadResult = await uploadFile({
      category,
      filePath: req.file.path,
      mimeType,
      originalName: req.file.originalname
    });

    if (req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    const noteData = {
      title,
      subject: resolvedSubjectName,
      subjectRef: subjectDoc._id,
      category,
      description,
      fileUrl: uploadResult.url,
      filePublicId: uploadResult.key,
      fileSize: uploadResult.size,
      fileType,
      mimeType,
      originalFileName: req.file.originalname,
      uploadedBy: req.user.id
    };

    if (category === 'mbbs') {
      noteData.mbbsYear = parseInt(mbbsYear);
    }

    const note = await Note.create(noteData);

    const { notifyNewBook } = require('../utils/contentNotify');
    notifyNewBook(note.toObject ? note.toObject() : note).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Note uploaded successfully',
      note
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Upload note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error uploading note',
      error: error.message
    });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    await deleteObject({
      category: note.category,
      key: note.filePublicId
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

exports.streamNoteFile = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    if (!canAccessNote(req.user, note)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this resource'
      });
    }

    const isDownload = req.query.download === 'true';
    if (isDownload && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can download books'
      });
    }

    const stream = await fetchFileStream(note);
    const contentType = note.mimeType || 'application/octet-stream';
    const ext = note.fileType === 'pdf' ? 'pdf' : (note.originalFileName?.split('.').pop() || 'file');

    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      isDownload
        ? `attachment; filename="${encodeURIComponent(note.title)}.${ext}"`
        : 'inline'
    );
    res.setHeader('Cache-Control', 'private, max-age=3600');
    stream.on('error', (streamError) => {
      console.error('Drive stream error:', streamError);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: 'Error streaming file from storage'
        });
      }
    });
    stream.pipe(res);
  } catch (error) {
    console.error('Stream note file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error streaming file',
      error: error.message
    });
  }
};
