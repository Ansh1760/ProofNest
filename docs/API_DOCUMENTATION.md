# ProofNest REST API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: HTTP-only cookies (`pn_access`, `pn_refresh`) or `Authorization: Bearer <token>`.

## Health
- `GET /api/health` — Public. Returns `200` with `{ database: "connected", storage: "mongodb-gridfs" }`.

## Authentication (`/api/auth`)
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user, hash password, set cookies |
| POST | `/api/auth/login` | Public | Verify credentials, issue rotating session cookies |
| POST | `/api/auth/refresh` | Cookie | Rotate `pn_refresh` and issue new `pn_access` |
| POST | `/api/auth/logout` | Cookie | Revoke current refresh token and clear cookies |
| POST | `/api/auth/logout-all` | Required | Increment `tokenVersion` and revoke all sessions |
| POST | `/api/auth/verify-email` | Public | Verify email using single-use token |
| POST | `/api/auth/resend-verification` | Required | Issue new email verification token |
| POST | `/api/auth/forgot-password` | Public | Generate 1-hour single-use reset token |
| POST | `/api/auth/reset-password` | Public | Reset password and revoke all sessions |
| GET | `/api/auth/me` | Required | Get current user profile & storage quota |
| PATCH | `/api/auth/me` | Required | Update name, AI consent, notification prefs |
| POST | `/api/auth/change-password` | Required | Change password and rotate session |
| GET | `/api/auth/export` | Required | Export all user records/metadata as JSON |
| DELETE | `/api/auth/me` | Required | Permanently delete user, records, and GridFS files |

## Dashboard & Search
- `GET /api/dashboard` (Auth) — Real MongoDB counts (`totalRecords`, `activeWarranties`, `activeDisputes`, `upcomingReminders`, `storageUsedBytes`, `categoryCounts`, `recentRecords`, `recentDocuments`, `upcomingReminders`).
- `GET /api/search?q=<query>` (Auth) — Scoped user-only search across records, documents, and disputes.

## Records (`/api/records`)
- `GET /api/records` (Auth) — Query params: `category`, `search`, `warrantyStatus`, `archived`, `trashed`, `sortBy`, `sortOrder`, `page`, `limit`.
- `POST /api/records` (Auth) — Body: `{ category, title, notes, tags, details }`. Validates category-specific fields with Zod and syncs auto-reminders.
- `GET /api/records/:id` (Auth) — Returns record + attached documents + reminders + disputes.
- `PATCH /api/records/:id` (Auth) — Update fields/details and resync auto-reminders.
- `POST /api/records/:id/trash` (Auth) — Soft-delete to trash.
- `POST /api/records/:id/restore` (Auth) — Restore from trash.
- `DELETE /api/records/:id` (Auth) — Permanently delete record, its documents, and GridFS binaries.

## Documents (`/api/documents`)
- `GET /api/documents` (Auth) — List documents (`recordId`, `search`, `trashed`, `documentType`).
- `GET /api/documents/comparisons` (Auth) — List before/after paired photos.
- `POST /api/documents` (Auth, `multipart/form-data`) — Upload up to 10 files (`files[]`) with `recordId`, `documentType`, `pairGroupId`, `pairRole`, `userCaptureDate`. Validates magic bytes, size, and quota; stores in GridFS with SHA-256.
- `GET /api/documents/:id` (Auth) — Get document metadata.
- `GET /api/documents/:id/file` (Auth) — Stream file bytes from GridFS (`?download=1` for attachment).
- `PATCH /api/documents/:id` (Auth) — Rename or update metadata.
- `POST /api/documents/:id/verify` (Auth) — Recompute SHA-256 from GridFS stream and compare with stored hash (`match` | `mismatch` | `unavailable`).
- `POST /api/documents/:id/trash` / `restore` (Auth) — Trash or restore document.
- `DELETE /api/documents/:id` (Auth) — Permanently delete from GridFS and decrement `storageUsedBytes`.

## Reminders & Notifications
- `GET /api/reminders` / `POST /api/reminders` (Auth)
- `POST /api/reminders/:id/complete` / `snooze` (Auth)
- `DELETE /api/reminders/:id` (Auth)
- `GET /api/notifications` / `POST /api/notifications/:id/read` / `POST /api/notifications/read-all` (Auth)

## Disputes (`/api/disputes`)
- `GET /api/disputes` / `POST /api/disputes` (Auth)
- `GET /api/disputes/:id` (Auth) — Includes `documents`, `timelineEvents`, and `completeness` score.
- `PATCH /api/disputes/:id` / `DELETE /api/disputes/:id` (Auth)
- `POST /api/disputes/:id/timeline` / `DELETE /api/disputes/:id/timeline/:eventId` (Auth)
- `POST /api/disputes/:id/ai-complaint` (Auth) — Body: `{ templateType, tone, consentConfirmed }`.
- `GET /api/disputes/:id/report-pdf` (Auth) — Streams downloadable A4 PDF report.

## Secure Sharing
- `GET /api/shares` / `POST /api/shares` / `POST /api/shares/:id/revoke` (Auth)
- `GET /api/shared/:token` (Public, rate-limited)
- `POST /api/shared/:token/verify` (Public, rate-limited)
- `GET /api/shared/:token/file` (Public, rate-limited)

## Error Response Format
```json
{
  "success": false,
  "code": "INVALID_FILE_CONTENT",
  "message": "Unsupported or invalid file content. Allowed types: PDF, JPEG, PNG, WebP."
}
```
