const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
const db = require('./db');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
const ALLOWED_EXPIRY = new Set([3600, 86400]);

async function createFile({ file, password, expirySeconds }) {
  if (!ALLOWED_EXPIRY.has(Number(expirySeconds))) {
    const e = new Error('Invalid expiry'); e.status = 400; e.expose = true; throw e;
  }
  if (password && (password.length < 4 || password.length > 128)) {
    const e = new Error('Password must be 4–128 chars'); e.status = 400; e.expose = true; throw e;
  }

  const id = require('uuid').v4();
  const passwordHash = password ? await bcrypt.hash(password, 10) : null;
  const expiresAt = Date.now() + Number(expirySeconds) * 1000;

  db.prepare(`INSERT INTO files
    (id, original_name, stored_name, size, mime_type, password_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, file.originalname, file.filename, file.size, file.mimetype, passwordHash, expiresAt, Date.now());

  return { id, expiresAt: new Date(expiresAt).toISOString(), passwordProtected: !!passwordHash };
}

function getFile(id) {
  return db.prepare('SELECT * FROM files WHERE id = ?').get(id);
}

async function verifyPassword(row, password) {
  if (!row.password_hash) return true;
  if (!password) return false;
  return bcrypt.compare(password, row.password_hash);
}

function safeFilePath(storedName) {
  // Prevent directory traversal: resolved path must stay inside UPLOAD_DIR.
  const resolved = path.resolve(UPLOAD_DIR, storedName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    const e = new Error('Forbidden'); e.status = 403; e.expose = true; throw e;
  }
  return resolved;
}

function incrementDownload(id) {
  db.prepare('UPDATE files SET download_count = download_count + 1 WHERE id = ?').run(id);
}

function deleteFile(row) {
  try { fs.unlinkSync(safeFilePath(row.stored_name)); } catch { /* ignore */ }
  db.prepare('DELETE FROM files WHERE id = ?').run(row.id);
}

module.exports = { createFile, getFile, verifyPassword, safeFilePath, incrementDownload, deleteFile };
