# SecureShare

Time-limited, password-protected file sharing.

## Structure
- `frontend/` — React + Vite client (uses Lovable Cloud / Supabase by default)
- `backend/`  — Reference Node.js + Express + SQLite server

## 1. Run frontend first
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:8080

## 2. Then run backend (optional reference server)
```bash
cd backend
cp .env.example .env
npm install
npm start
```
Backend runs on http://localhost:4000
