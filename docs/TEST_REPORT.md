# ProofNest Test & Verification Report

## 1. Automated Backend Tests (`npm --prefix server test`)
Executed with **Vitest 2.1.9 + Supertest 7.0.0 + mongodb-memory-server 10.1.3** (`server/src/tests/proofnest.test.js`):

- **Result:** **11 passed / 11 total** (100% pass, 1.74s test execution)
- Covered scenarios:
  1. `GET /api/health` confirms MongoDB connection and `mongodb-gridfs` storage mode.
  2. User registration sets `HttpOnly` `pn_access` and `pn_refresh` cookies and rejects weak passwords (`400`).
  3. Login & single-use forgot/reset password flow works end-to-end.
  4. Category-specific Zod validation rejects missing required fields and `POST /api/records` auto-generates `warranty_expiry` reminders.
  5. Magic-byte upload validation rejects spoofed `.pdf` containing `<script>` (`400 INVALID_FILE_CONTENT`) and stores valid PDFs in GridFS with 64-char SHA-256 hex digest.
  6. Cross-user IDOR prevention: User B receives `404` on User A's records/documents; unauthenticated file requests receive `401`.
  7. SHA-256 integrity verification returns `match` for unmodified GridFS files and `mismatch` when stored hash differs.
  8. `processDueReminders()` creates reminder notifications idempotently (second run creates zero duplicates).
  9. Dispute creation, timeline events, template-fallback complaint generation, and `application/pdf` Evidence Report streaming succeed.
  10. Password-protected shared links enforce password verification, `maxDownloads: 1` (`410` on second attempt), and immediate revocation (`410`).
  11. PNG before/after photo upload and `GET /api/dashboard` aggregation return accurate counts and `storageUsedBytes`.

## 2. Automated Frontend Tests (`npm --prefix client test`)
Executed with **Vitest 2.1.9 + React Testing Library 16.1.0** (`client/src/test/App.test.jsx`):
- **Result:** **1 passed / 1 total** — verifies `LandingPage` renders ProofNest branding and primary navigation links.

## 3. Production Frontend Build (`npm --prefix client run build`)
Executed with **Vite 6.4.6**:
- **Result:** **Passed** (`1755 modules transformed`, `dist/index.html`, `dist/assets/index-BH9upJIH.css`, `dist/assets/index-BwEVspoL.js`).

## 4. Issues Caught & Fixed During Testing
1. **Middleware Scoping Leak:** `reminderRoutes` and `dashboardRoutes` initially used `router.use(requireAuth)` while mounted at `/api`, which caused public `/api/shared/:token` requests to return `401`. Fixed by applying `requireAuth` per route instead of router-wide on `/api`.
2. **Relative Import Paths in Frontend Pages:** Fixed `../components/Logo` -> `../../components/Logo` in `LandingPage.jsx` and `../utils/formatters` -> `../../utils/formatters` in `DashboardPage.jsx`.

## 5. Manual / Browser Responsive Verification Note
- Automated headless browser (Playwright) responsive screenshots were not executed in this run. Responsive layout classes (`320px`–`1440px`), mobile navigation drawer, and card-based table alternatives were implemented with Tailwind CSS breakpoints (`sm`, `md`, `lg`, `xl`) and `overflow-x: hidden`.
