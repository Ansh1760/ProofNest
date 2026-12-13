# ProofNest — Every proof, in one safe place.

ProofNest is a full-stack **MERN (MongoDB, Express, React, Node.js)** Personal Evidence Management Platform designed to organize purchase invoices, warranties, PG/rental agreements, security deposit receipts, repair bills, before-and-after inspection photos, reminders, and dispute timelines in one private, verifiable vault.

## Real-World Problem & Solution

Important personal documents are routinely scattered across WhatsApp chats, email threads, phone galleries, and paper folders. When a warranty claim is rejected or a rental security deposit is delayed, users struggle to assemble proof chronologically.

ProofNest converts scattered files into structured, category-specific records backed by:
- **MongoDB + GridFS** as the unified database and private binary file store (free-tier friendly, zero external storage service dependencies).
- **HTTP-only cookie JWT authentication** with rotating refresh tokens and server-side revocation.
- **Automated deadline reminders** with idempotent notifications.
- **Local browser OCR** (`tesseract.js`) with user confirmation before saving.
- **SHA-256 file integrity verification**, **Evidence Completeness scoring**, **consent-based AI complaint drafting** (with template fallback), **PDFKit evidence reports**, and **revocable expiring share links**.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, TanStack Query, Axios, Lucide React, Tesseract.js
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, MongoDB GridFS, JWT, bcryptjs, Multer, Zod, PDFKit, Nodemailer, node-cron
- **Testing:** Vitest, Supertest, React Testing Library, `mongodb-memory-server`

## Project Structure

```
proofnest/
  client/                 # React + Vite + Tailwind frontend
    src/
      components/         # Reusable UI components (Logo, ConfirmDialog, ProtectedRoute)
      context/            # AuthContext, ToastContext
      layouts/            # DashboardLayout (collapsible navy sidebar + mobile drawer)
      pages/
        public/           # Landing, Login, Register, Verify, Reset, Legal, SharedView
        app/              # Dashboard, Records, RecordForm, RecordDetail, Disputes, Reminders, etc.
      services/           # Axios client with automatic refresh-token retry
      utils/              # Formatters & local Tesseract OCR parser
  server/                 # Express + Mongoose + GridFS backend
    src/
      config/             # env.js, db.js (MongoDB + GridFSBucket + dev memory-server fallback)
      controllers/        # auth, record, document, reminder, dispute, share, dashboard
      jobs/               # Persistent node-cron reminder processor
      middleware/         # auth, errorHandler, rateLimiters, sanitize, upload, validate
      models/             # 10 Mongoose schemas
      routes/             # Express route definitions
      services/           # gridfsService, reminderService, completenessService, aiComplaintService, pdfReportService, emailService, auditService
      tests/              # Vitest + Supertest integration & security tests
      utils/              # AppError, asyncHandler, crypto, fileValidation, seed.js
      validators/         # Zod schemas
  docs/                   # Interview & architecture documentation
```

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables
Copy the example files:
- `server/.env.example` -> `server/.env`
- `client/.env.example` -> `client/.env`

> **Note:** If `MONGODB_URI` is left blank in `server/.env` during local development, ProofNest automatically starts an in-memory `mongodb-memory-server` instance (including GridFS support). For persistent data or MongoDB Atlas, set `MONGODB_URI` in `server/.env`.

### 3. Optional: Seed Fictional Demo Data
```bash
npm run seed
```
Seeds `demo@proofnest.local` / `DemoPass123!` with sample Electronics, PG Rental, Repair, and Dispute records (for local development only).

### 4. Start Backend & Frontend
```bash
# Terminal 1 (Backend on http://localhost:5000)
npm run dev:server

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev:client
```

### 5. Run Tests
```bash
npm run test:server
npm run test:client
npm run build:client
```

## Deployment Overview

- **Frontend:** Deploy `client/` to Vercel (`npm run build`, output `dist/`, set `VITE_API_URL` to your backend `/api` URL).
- **Backend:** Deploy `server/` to Render or Railway (`npm start`, set `NODE_ENV=production`, `MONGODB_URI`, `CLIENT_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`).
- **Database & File Storage:** MongoDB Atlas (M0 free tier works out of the box with GridFS). Keep `DEFAULT_USER_STORAGE_QUOTA_BYTES` and `MAX_FILE_SIZE_BYTES` conservative on free tiers.

## Known Limitations

- **Malware scanning:** Files undergo magic-byte, extension, and size validation before GridFS storage, but antivirus/ClamAV quarantine scanning is not integrated in this local setup.
- **Background jobs on serverless/free hosting:** `node-cron` runs inside the Node process. If a free-tier Render instance sleeps due to inactivity, reminders catch up when the server wakes (startup check) or via an external cron ping.
- **External credentials:** Gemini AI uses a template fallback when `GEMINI_API_KEY` is unset; Nodemailer uses JSON console fallback when SMTP credentials are unset.
