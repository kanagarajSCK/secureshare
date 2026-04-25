const db = require('./db');
const { deleteFile } = require('./fileService');

function runCleanup() {
  const expired = db.prepare('SELECT * FROM files WHERE expires_at < ?').all(Date.now());
  for (const row of expired) deleteFile(row);
  if (expired.length) console.log(`[cleanup] removed ${expired.length} expired file(s)`);
}

exports.startCleanupJob = () => {
  // Run every 10 minutes
  setInterval(runCleanup, 10 * 60 * 1000);
  runCleanup();
};

exports.runCleanup = runCleanup;
