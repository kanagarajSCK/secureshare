const express = require('express');
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/fileController');
const { uploader } = require('../middlewares/upload');

const router = express.Router();

const uploadLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });
const downloadLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 30 });

router.post('/upload', uploadLimit, uploader.single('file'), ctrl.upload);
router.get('/download/:id', downloadLimit, ctrl.getInfo);
router.post('/download/:id', downloadLimit, ctrl.download);
router.post('/verify', downloadLimit, ctrl.verify);

module.exports = router;
