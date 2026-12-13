# ProofNest Codebase Learning Roadmap

Follow this 13-step sequence to master the entire ProofNest codebase:

1. **JavaScript ES6 & Utilities** — Study `server/src/utils/AppError.js`, `asyncHandler.js`, `crypto.js`, and `client/src/utils/formatters.js` (arrow functions, destructuring, `Promise.resolve`, `crypto`).
2. **React Frontend Foundation** — Study `client/src/main.jsx`, `client/src/App.jsx`, `client/src/layouts/DashboardLayout.jsx` (React Router v7, layouts, responsive drawer).
3. **Node.js & Express Architecture** — Study `server/src/server.js`, `server/src/app.js`, and `server/src/middleware/errorHandler.js` (middleware pipeline, graceful shutdown).
4. **MongoDB & Mongoose Models** — Study `server/src/config/db.js` and all 10 files in `server/src/models/` (references, compound indexes, TTL index on `RefreshToken`).
5. **REST APIs & Zod Validation** — Study `server/src/validators/recordValidators.js` and `server/src/controllers/recordController.js` (status codes, pagination, `.superRefine()`).
6. **Authentication (JWT + Rotating Refresh)** — Study `server/src/controllers/authController.js` and `client/src/services/api.js` (HTTP-only cookies, `familyId` reuse detection, Axios interceptor queue).
7. **Authorization & IDOR Prevention** — Study `server/src/middleware/auth.js` and ownership checks in `recordController.js` / `documentController.js`.
8. **File Management (MongoDB GridFS)** — Study `server/src/utils/fileValidation.js`, `server/src/services/gridfsService.js`, and `server/src/controllers/documentController.js` (magic bytes, streams, SHA-256).
9. **Reminder & Notification System** — Study `server/src/services/reminderService.js` and `server/src/jobs/reminderJob.js` (idempotent `node-cron` with `$addToSet` and unique index).
10. **Dispute Management & PDFKit** — Study `server/src/controllers/disputeController.js`, `completenessService.js`, and `pdfReportService.js`.
11. **Local OCR & AI Integration** — Study `client/src/utils/ocrParser.js` (`tesseract.js`) and `server/src/services/aiComplaintService.js` (Gemini + template fallback).
12. **Security Deep-Dive** — Study `server/src/middleware/sanitize.js`, `rateLimiters.js`, and `docs/SECURITY.md`.
13. **Testing & Deployment** — Study `server/src/tests/proofnest.test.js`, `server/src/utils/seed.js`, and `README.md`.
