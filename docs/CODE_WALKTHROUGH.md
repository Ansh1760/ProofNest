# ProofNest Code Walkthrough

This guide walks through the implemented codebase in study order for interviews.

## 1. Backend Entry & Configuration (`server/src/config/`, `server/src/app.js`, `server/src/server.js`)
- `env.js` loads `.env`, validates production secrets, and exports typed numeric limits (`maxFileSizeBytes`, `defaultUserStorageQuotaBytes`).
- `db.js` connects Mongoose to `MONGODB_URI` (or starts `mongodb-memory-server` in dev/test when unset) and initializes `GridFSBucket` (`bucketName: 'documents'`).
- `app.js` wires security middleware (`helmet`, strict `cors`, `cookieParser`, `sanitizeRequest`, `csrfOriginCheck`, `apiLimiter`), mounts `/api/*` routes, and finishes with `notFoundHandler` and `errorHandler`.

## 2. Security & Auth (`server/src/middleware/`, `server/src/controllers/authController.js`)
- `auth.js` (`requireAuth`) verifies the `pn_access` JWT cookie and checks `decoded.tv === user.tokenVersion` so `logoutAllDevices` revokes tokens immediately.
- `authController.js` implements rotating refresh tokens (`RefreshToken` model with `familyId`). Presenting an already-revoked refresh token revokes the entire token family.
- `sanitize.js` strips `$` and `.` keys recursively to prevent NoSQL operator injection, and checks `Origin`/`Referer` for CSRF defense.

## 3. Records & Auto-Reminders (`server/src/validators/recordValidators.js`, `recordController.js`, `reminderService.js`)
- `recordValidators.js` uses Zod `.superRefine()` to validate category-specific `details` (`electronics`, `rental`, `repair`, `other`) and normalizes `primaryDate`, `expiryDate`, and `amount` for fast sorting/filtering.
- `syncRecordAutoReminders()` upserts reminders keyed by `(ownerId, recordId, autoSourceKey)` so editing a record updates due dates without creating duplicate reminders.

## 4. GridFS Vault & SHA-256 Integrity (`server/src/utils/fileValidation.js`, `services/gridfsService.js`, `controllers/documentController.js`)
- `fileValidation.js` inspects raw buffer magic bytes (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`) and verifies extension parity.
- `gridfsService.js` streams buffers into MongoDB GridFS while computing `sha256Hash`. `computeGridFSFileSha256()` re-streams stored chunks from GridFS for integrity verification.

## 5. Reminders, Disputes, Completeness, AI, and PDF (`jobs/reminderJob.js`, `services/`, `disputeController.js`)
- `reminderJob.js` uses `node-cron` and atomic `$addToSet` on `triggeredOffsets` + unique `Notification.uniqueKey` so server restarts never send duplicate alerts.
- `completenessService.js` evaluates category-specific checklists and returns transparent percentages with a non-legal-advice disclaimer.
- `aiComplaintService.js` checks consent, minimizes fields, calls Gemini REST API if `GEMINI_API_KEY` is set, and falls back to structured templates otherwise.
- `pdfReportService.js` uses `PDFKit` (`bufferPages: true`) to render an A4 report with page numbers.

## 6. Frontend (`client/src/`)
- `services/api.js` configures Axios (`withCredentials: true`) with a response interceptor that queues concurrent 401 requests while calling `/auth/refresh`.
- `layouts/DashboardLayout.jsx` implements the dark navy `#172554` collapsible sidebar, mobile drawer, debounced global search, notification badge, and profile menu.
- `utils/ocrParser.js` runs `tesseract.js` locally in the browser and extracts candidate invoice fields for user review in `RecordFormPage.jsx`.
