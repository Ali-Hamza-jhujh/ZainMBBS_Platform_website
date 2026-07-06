const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { sanitizeFilename } = require('../utils/sanitize');

const ALLOWED_MIME_TYPES = {
  'application/pdf': { ext: '.pdf', label: 'PDF' },
  'application/epub+zip': { ext: '.epub', label: 'EPUB' },
  'application/msword': { ext: '.doc', label: 'DOC' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: '.docx', label: 'DOCX' },
  'application/vnd.ms-powerpoint': { ext: '.ppt', label: 'PPT' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { ext: '.pptx', label: 'PPTX' },
  'text/plain': { ext: '.txt', label: 'TXT' },
  'image/jpeg': { ext: '.jpg', label: 'Image' },
  'image/png': { ext: '.png', label: 'Image' },
  'image/webp': { ext: '.webp', label: 'Image' },
  'image/gif': { ext: '.gif', label: 'Image' }
};

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedName = sanitizeFilename(file.originalname);
    const ext = path.extname(sanitizedName);
    const name = path.basename(sanitizedName, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(new Error('File type not supported. Allowed: PDF, EPUB, DOC, DOCX, PPT, PPTX, TXT, and images.'), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1
  }
});

const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size cannot exceed 50MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Only one file can be uploaded at a time'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`
    });
  }
  if (err?.message?.includes('File type')) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next(err);
};

const getFileMeta = (mimetype) => ALLOWED_MIME_TYPES[mimetype] || { ext: '', label: 'File' };

module.exports = upload;
module.exports.handleMulterError = handleMulterError;
module.exports.ALLOWED_MIME_TYPES = ALLOWED_MIME_TYPES;
module.exports.getFileMeta = getFileMeta;
