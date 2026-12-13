# ProofNest System Architecture

## 1. High-Level Architecture

ProofNest uses a modular 3-tier MERN architecture with **MongoDB Atlas + GridFS** serving as both the relational-style document metadata store and private binary file storage.

```mermaid
flowchart LR
  User["User Browser (React + Vite + Tesseract.js)"] -->|HTTPS / HTTP-Only Cookies| API["Express.js REST API"]
  API --> AuthMW["JWT & Ownership Middleware"]
  AuthMW --> Controllers["Domain Controllers"]
  Controllers --> Mongoose["Mongoose ODM (10 Models)"]
  Controllers --> GridFS["MongoDB GridFSBucket ('documents')"]
  Cron["node-cron Reminder Job"] --> Mongoose
  Controllers -->|Optional Opt-in| Gemini["Gemini API (or Template Fallback)"]
  Cron -->|Optional| SMTP["Nodemailer SMTP (or Console Fallback)"]
```

## 2. Database Entity-Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ REFRESH_TOKEN : "has sessions"
  USER ||--o{ RECORD : "owns"
  USER ||--o{ DOCUMENT : "owns"
  USER ||--o{ DISPUTE : "owns"
  USER ||--o{ REMINDER : "owns"
  USER ||--o{ NOTIFICATION : "receives"
  USER ||--o{ SHARED_LINK : "creates"
  USER ||--o{ AUDIT_LOG : "generates"
  RECORD ||--o{ DOCUMENT : "contains"
  RECORD ||--o{ REMINDER : "triggers"
  RECORD ||--o{ DISPUTE : "linked to"
  DISPUTE ||--o{ TIMELINE_EVENT : "tracks"
  REMINDER ||--o{ NOTIFICATION : "fires"
```

## 3. Authentication & Token Rotation Flow

1. User registers or logs in via `/api/auth/register` or `/api/auth/login`.
2. Backend hashes password with `bcryptjs`, issues a short-lived `pn_access` JWT (15m) and an opaque random `pn_refresh` token (7d) in **HTTP-only** cookies.
3. Only the **SHA-256 hash** of the refresh token is stored in `RefreshToken` alongside a `familyId`.
4. When `pn_access` expires, the Axios response interceptor calls `POST /api/auth/refresh`.
5. The server rotates the refresh token (revoking the old one and issuing a new one in the same `familyId`). If a previously revoked token is reused, the entire family is revoked immediately.
6. `POST /api/auth/logout-all` increments `user.tokenVersion`, invalidating all active access tokens immediately.

## 4. Private File Upload & GridFS Integrity Flow

1. Client uploads via `multipart/form-data` (`POST /api/documents`).
2. `multer` buffers the upload in memory up to `MAX_FILE_SIZE_BYTES` (5 MB default).
3. `validateUploadedFile()` inspects **magic bytes** (`%PDF-`, `FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`) and verifies the file extension matches the detected MIME type.
4. Server checks `user.storageUsedBytes + batchSize <= user.storageQuotaBytes`.
5. `uploadBufferToGridFS()` streams the buffer into MongoDB GridFS (`documents.files` & `documents.chunks`) while computing its **SHA-256** digest.
6. Document metadata (`gridfsFileId`, `sha256Hash`, `ownerId`, `recordId`) is saved in `Document`.
7. Downloads (`GET /api/documents/:id/file`) verify `ownerId === req.user._id` and stream directly from GridFS with `X-Content-Type-Options: nosniff`.
8. Integrity verification (`POST /api/documents/:id/verify`) streams bytes from GridFS, recomputes SHA-256, and compares with `doc.sha256Hash` using `crypto.timingSafeEqual`.

## 5. Reminder, OCR, AI, and PDF Workflows

- **Reminders:** Creating or updating a `Record` runs `syncRecordAutoReminders()`, upserting reminders by `(ownerId, recordId, autoSourceKey)`. `node-cron` runs `processDueReminders()`, which uses atomic `$addToSet` on `triggeredOffsets` and a unique index on `Notification.uniqueKey` to prevent duplicate alerts across restarts.
- **OCR:** `tesseract.js` runs locally in the user's browser (`ocrParser.js`). Extracted fields are displayed in an editable confirmation form and never auto-saved unverified.
- **AI Complaints:** Requires explicit `consentConfirmed: true`. Sends minimized case fields to Gemini API with strict untrusted-data framing; falls back to deterministic templates if `GEMINI_API_KEY` is unset.
- **PDF Reports:** `pdfReportService.js` streams a paginated A4 report using `PDFKit` containing case summary, completeness checklist, chronological timeline, document index, SHA-256 hashes, and legal disclaimer.
