# SecureShare — Express Reference Backend

Node.js + Express + Multer + SQLite implementation matching the SecureShare spec.
The Lovable-deployed app uses Lovable Cloud (Postgres + private Storage + Edge Functions);
this folder is a self-contained reference implementation you can deploy to Render or Railway.

## Run locally

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

## API

- `POST /api/upload`     — multipart `file`, optional `password`, `expirySeconds` (3600 | 86400)
- `GET  /api/download/:id` — returns metadata; 410 if expired
- `POST /api/download/:id` — body `{ password }`, streams the file
- `POST /api/verify`     — body `{ fileId, password }` → `{ success: true }`

## Security

- Bcrypt password hashing (cost 10), never plaintext
- File size + type validation, forbidden MIME blocklist
- UUID stored filenames; original name preserved only in DB
- Path traversal prevented via `safeFilePath` (resolved path must stay in upload dir)
- Per-IP rate limiting (`express-rate-limit`)
- Centralized error handler — no internal details leaked
- Streamed downloads (`fs.createReadStream`)
- Auto-deletion: on expired access + scheduled cleanup every 10 minutes
