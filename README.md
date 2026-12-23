# HRMS Odoo

React/Vite/TypeScript frontend and Express/Mongoose backend for HRMS.

## Prerequisites

- Node.js 18 or newer
- MongoDB

## Setup

1. Copy `backend/.env.example` to `backend/.env` and set a long random `JWT_SECRET` plus the MongoDB URI.
2. Install dependencies:
   ```powershell
   npm install
   npm run install-all
   ```
3. Start both applications:
   ```powershell
   npm run dev
   ```

Frontend: http://localhost:5173  
Backend: http://localhost:5000

## Environment

Required backend variables:

- `MONGO_URI`
- `JWT_SECRET`

Optional: `PORT`, `JWT_EXPIRE`, `CORS_ORIGINS`.

Never commit `backend/.env`. If an `.env` containing credentials was committed or shared, rotate its secrets.

## Seed script

The seed script is not run automatically. It is blocked in production.

```powershell
cd backend
npm run seed:demo
```

Use `node seed.js --reset` only for an explicit disposable/demo reset. The reset option deletes existing demo users and salary data.

## Tests and builds

Backend:
```powershell
cd backend
npm test
npm start
```

Frontend:
```powershell
cd frontend
npm run build
npm run lint
```
