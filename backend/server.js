require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const { errorHandler } = require('./middlewares/errorHandler');
const { startCleanupJob } = require('./services/cleanupService');

const app = express();
const PORT = process.env.PORT || 4000;
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '1mb' }));

// Basic global rate limit (per IP)
app.use(rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }));

app.use('/api', routes);

app.get('/health', (_, res) => res.json({ ok: true }));

app.use(errorHandler);

startCleanupJob();

app.listen(PORT, () => console.log(`SecureShare backend running on :${PORT}`));
