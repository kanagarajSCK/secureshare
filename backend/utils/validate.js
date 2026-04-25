const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

exports.assertUuid = (id) => {
  if (!UUID_RE.test(id || '')) {
    const e = new Error('Invalid id'); e.status = 400; e.expose = true; throw e;
  }
};

exports.sanitizeFilename = (name) =>
  String(name || 'file').replace(/[\\/\x00-\x1f]/g, '_').slice(0, 255);
