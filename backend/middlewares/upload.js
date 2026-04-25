const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const MAX = (Number(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024;
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '').slice(0, 16) || '.bin';
    cb(null, `${uuidv4()}${ext}`);
  },
});

const FORBIDDEN = new Set(['application/x-msdownload', 'application/x-sh']);

exports.uploader = multer({
  storage,
  limits: { fileSize: MAX, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (FORBIDDEN.has(file.mimetype)) return cb(new Error('File type not allowed'));
    cb(null, true);
  },
});
