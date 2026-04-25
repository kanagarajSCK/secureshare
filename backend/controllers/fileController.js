const fs = require('fs');
const svc = require('../services/fileService');
const { assertUuid, sanitizeFilename } = require('../utils/validate');

exports.upload = async (req, res, next) => {
  try {
    if (!req.file) { const e = new Error('No file provided'); e.status = 400; e.expose = true; throw e; }
    const { password = '', expirySeconds = 3600 } = req.body;
    const result = await svc.createFile({ file: req.file, password, expirySeconds });
    res.status(201).json(result);
  } catch (err) { next(err); }
};

exports.getInfo = (req, res, next) => {
  try {
    assertUuid(req.params.id);
    const row = svc.getFile(req.params.id);
    if (!row) return res.status(404).json({ error: 'File not found' });
    if (row.expires_at < Date.now()) { svc.deleteFile(row); return res.status(410).json({ error: 'Link expired' }); }
    res.json({
      id: row.id,
      originalName: row.original_name,
      size: row.size,
      mimeType: row.mime_type,
      expiresAt: new Date(row.expires_at).toISOString(),
      passwordProtected: !!row.password_hash,
      downloadCount: row.download_count,
    });
  } catch (err) { next(err); }
};

exports.verify = async (req, res, next) => {
  try {
    const { fileId, password } = req.body || {};
    assertUuid(fileId);
    const row = svc.getFile(fileId);
    if (!row) return res.status(404).json({ error: 'File not found' });
    if (row.expires_at < Date.now()) { svc.deleteFile(row); return res.status(410).json({ error: 'Link expired' }); }
    const ok = await svc.verifyPassword(row, password);
    if (!ok) return res.status(403).json({ error: 'Invalid password' });
    res.json({ success: true });
  } catch (err) { next(err); }
};

exports.download = async (req, res, next) => {
  try {
    assertUuid(req.params.id);
    const { password = '' } = req.body || {};
    const row = svc.getFile(req.params.id);
    if (!row) return res.status(404).json({ error: 'File not found' });
    if (row.expires_at < Date.now()) { svc.deleteFile(row); return res.status(410).json({ error: 'Link expired' }); }

    const ok = await svc.verifyPassword(row, password);
    if (!ok) return res.status(row.password_hash ? 403 : 400).json({ error: row.password_hash ? 'Invalid password' : 'Bad request' });

    const filePath = svc.safeFilePath(row.stored_name); // prevents traversal
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File missing' });

    const safeName = sanitizeFilename(row.original_name).replace(/"/g, '_');
    res.setHeader('Content-Type', row.mime_type || 'application/octet-stream');
    res.setHeader('Content-Length', row.size);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');

    svc.incrementDownload(row.id);
    fs.createReadStream(filePath).on('error', next).pipe(res); // streamed, not buffered
  } catch (err) { next(err); }
};
