// Centralized error handler. Never leak internals.
exports.errorHandler = (err, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error('[error]', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large' });
  if (err.message === 'File type not allowed') return res.status(415).json({ error: err.message });
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Internal error' });
};
