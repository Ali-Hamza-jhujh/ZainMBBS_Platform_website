const express = require('express');
const router = express.Router();
const {
  getNotes,
  getNote,
  getSubjects,
  uploadNote,
  deleteNote,
  streamNoteFile
} = require('../controllers/noteController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes (protected by authentication)
router.get('/', protect, getNotes);
router.get('/subjects/:category', protect, getSubjects);
router.get('/:id/file', protect, streamNoteFile);
router.get('/:id', protect, getNote);

// Admin routes
const { handleMulterError } = require('../middleware/upload');
router.post('/', protect, authorize('admin'), upload.single('file'), handleMulterError, uploadNote);
router.delete('/:id', protect, authorize('admin'), deleteNote);

module.exports = router;