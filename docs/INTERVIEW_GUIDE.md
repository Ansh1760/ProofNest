# ProofNest Technical Interview Guide

## Project Pitches

- **30-Second Intro:** "ProofNest is a full-stack MERN personal evidence management platform. It helps users organize purchase invoices, warranties, PG rental agreements, repair bills, and dispute timelines in one private vault backed by MongoDB GridFS, HTTP-only JWT rotation, local browser OCR, SHA-256 integrity checks, and PDFKit evidence reports."
- **2-Minute Explanation:** Cover the real-world problem (scattered documents across WhatsApp/emails), the 4-category dynamic record model (`electronics`, `rental`, `repair`, `other`), unified MongoDB + GridFS storage with magic-byte validation and per-user quotas, rotating refresh tokens with reuse detection, idempotent `node-cron` reminders, local `tesseract.js` OCR, consent-based AI complaint drafting with template fallback, and PDFKit export.
- **STAR Example (Bug Caught During Testing):**
  - *Situation:* While running our Supertest suite, public shared-link requests (`GET /api/shared/:token`) unexpectedly returned `401 Unauthorized`.
  - *Task:* Isolate why an intentionally public, token-authenticated route was blocked.
  - *Action:* Traced Express middleware mounting in `app.js` and found `reminderRoutes` used `router.use(requireAuth)` while mounted at `/api`, intercepting all subsequent `/api/*` routes. Refactored `reminderRoutes` and `dashboardRoutes` to attach `requireAuth` per route.
  - *Result:* All 11 backend security and integration tests passed cleanly.

## Resume Bullet Points
- Engineered **ProofNest**, a full-stack MERN evidence vault using **MongoDB GridFS**, **Express**, **React**, and **Tailwind CSS** with **HTTP-only JWT** authentication and rotating refresh-token theft detection.
- Built a secure file pipeline with **magic-byte validation**, per-user storage quotas, **SHA-256** integrity verification, and **PDFKit** evidence report streaming.
- Implemented idempotent **node-cron** deadline reminders, in-browser **Tesseract.js OCR** bill scanning, and **Vitest/Supertest** security tests covering IDOR and upload spoofing.

---

## 50+ Interview Questions & Answers (Based on ProofNest)

### JavaScript ES6, Async & Node.js
1. **Why use `asyncHandler` in Express routes?** It wraps async controllers with `Promise.resolve(...).catch(next)` so rejected promises reach `errorHandler` instead of causing unhandled rejections.
2. **How does `Promise.all` improve `getDashboardSummary`?** It executes 9 independent MongoDB `countDocuments`/`find`/`aggregate` queries concurrently instead of sequentially.
3. **Why use `crypto.timingSafeEqual` in `safeCompareHex`?** Constant-time comparison prevents timing side-channel attacks when comparing cryptographic hashes.
4. **Difference between `Buffer` and `Stream` in GridFS?** `multer.memoryStorage()` gives a `Buffer` for fast magic-byte validation and SHA-256 hashing; `openDownloadStream()` pipes chunks directly to `res` without buffering the whole file in RAM on download.
5. **Why ESM (`"type": "module"`) in Node.js?** Standardizes `import/export` syntax across both `client/` and `server/`, aligning with Vite and Vitest.
6. **How do you prevent prototype/NoSQL operator injection in JS objects?** `sanitizeRequest` recursively strips keys starting with `$` or containing `.` from `req.body`, `req.query`, and `req.params`.
7. **What is `Object.assign` vs explicit destructuring?** For user profile updates (`updateMe`), we destructure only allowed fields (`name`, `aiConsentGiven`, `notificationPreferences`) to prevent mass-assignment of `storageQuotaBytes` or `tokenVersion`.
8. **How does debounced search work in `DashboardLayout.jsx`?** A `useEffect` sets a 300ms `setTimeout` on `searchQuery` and clears it on cleanup, preventing an API call on every keystroke.
9. **What is `Array.from(new Set(...))` used for in `recordController.js`?** Deduplicating user-supplied tags cleanly.
10. **Why `process.on('SIGINT', shutdown)` in `server.js`?** Ensures `stopReminderCron()`, HTTP server close, and `disconnectDB()` run gracefully on exit.

### React, Hooks, State & Router
11. **Why TanStack Query alongside React Context?** `AuthContext` holds global session state (`user`), while TanStack Query handles server-state caching, loading states, and cache invalidation (`invalidateQueries`) after mutations.
12. **How does `ProtectedRoute.jsx` prevent flash-redirects on reload?** It renders a loading spinner while `AuthContext` resolves `GET /api/auth/me` before deciding to render `<Outlet />` or `<Navigate to="/login" />`.
13. **How does `services/api.js` handle concurrent 401s?** It queues failed requests in `failedQueue` while a single `POST /api/auth/refresh` runs, then retries all queued requests once refreshed.
14. **How does `RecordFormPage.jsx` handle dynamic category fields?** It switches the form section based on `category` state and stores category-specific inputs inside `details`.
15. **Why use `ErrorBoundary.jsx`?** Catches unexpected React render errors so the user sees a clean recovery screen instead of a blank page.
16. **How is mobile responsiveness achieved in `RecordsPage.jsx`?** Wide tables use `hidden md:block`, while mobile viewports render stacked `md:hidden` cards.
17. **How does `DashboardLayout.jsx` handle outside clicks on dropdowns?** Uses `useRef` + `mousedown` listener in `useEffect` to close the search popover and profile menu.
18. **Why avoid storing JWTs in `localStorage`?** `localStorage` is readable by any XSS script; `HttpOnly` cookies cannot be read by JavaScript.

### Express, REST APIs & Validation
19. **Why Zod over manual `if` checks?** Zod provides declarative schemas, type coercion (e.g., string dates to `Date`), and structured field-level error messages in `errorHandler.js`.
20. **How does `recordValidators.js` validate 4 different categories?** Uses `.superRefine()` to select the matching category schema (`electronicsDetailsSchema`, etc.) based on `data.category`.
21. **What HTTP status codes does ProofNest use?** `200` OK, `201` Created, `400` Validation/Bad Input, `401` Unauthorized, `403` CSRF Mismatch, `404` Not Found/IDOR, `409` Duplicate Email, `410` Expired/Revoked Share Link, `413` Quota Exceeded, `429` Rate Limited.
22. **Why `helmet` and `X-Content-Type-Options: nosniff`?** Prevents browsers from MIME-sniffing uploaded documents as executable HTML/JS.
23. **How does `csrfOriginCheck` work?** Verifies `Origin` or `Referer` matches `CLIENT_URL` on state-changing requests carrying auth cookies.
24. **Why separate `app.js` and `server.js`?** `createApp()` returns the Express app without calling `app.listen()`, allowing Supertest to test routes directly in memory.

### MongoDB, Mongoose & GridFS
25. **Why MongoDB GridFS instead of storing Buffers in Mongoose documents?** Ordinary BSON documents have a 16 MB limit and bloat collection scans; GridFS chunks files (`documents.files` + `documents.chunks`) cleanly within MongoDB Atlas.
26. **How do you enforce free-tier storage limits?** `User` tracks `storageUsedBytes` vs `storageQuotaBytes` (50 MB default); uploads check quota upfront and permanent deletes decrement it.
27. **What indexes are defined in ProofNest?** Compound indexes like `{ ownerId: 1, category: 1, isTrashed: 1, createdAt: -1 }`, TTL index on `RefreshToken.expiresAt`, and partial unique indexes on `Reminder.autoSourceKey` and `Notification.uniqueKey`.
28. **Why use `.lean()` in read queries?** Returns plain JS objects instead of hydrated Mongoose documents, reducing memory overhead.
29. **How does `mongodb-memory-server` help development?** Allows tests and local evaluation to run full MongoDB + GridFS queries with zero external database setup.
30. **What happens on `deleteRecordPermanently`?** Deletes all GridFS binaries for the record's documents, deletes `Document` & `Reminder` rows, deletes the `Record`, and decrements `user.storageUsedBytes`.

### Authentication, Security & Sharing
31. **How does refresh token rotation detect theft?** Each login creates a `familyId`. Refreshing revokes the old token and issues a new one. If a revoked token is reused, all tokens in that `familyId` are revoked.
32. **How does `logoutAllDevices` work?** Increments `user.tokenVersion` and revokes all `RefreshToken` rows; `requireAuth` rejects any JWT whose `tv` claim doesn't match.
33. **How are verification, reset, and share tokens stored?** Only their SHA-256 hashes are stored in MongoDB, never plaintext tokens.
34. **How is IDOR prevented?** Every query includes `ownerId: req.user._id`, never trusting an `:id` parameter alone.
35. **How are shared links isolated?** `loadSharedResource` scopes strictly to `link.resourceId` and `link.ownerId`, and `downloadPublicSharedFile` enforces `maxDownloads`, expiration, revocation, and optional bcrypt password.
36. **Why validate magic bytes instead of `file.mimetype`?** Attackers can rename `evil.html` to `invoice.pdf` and spoof headers; inspecting the first bytes (`%PDF-`, `89 50 4E 47`) verifies actual content.

### Reminders, OCR, AI, Integrity & PDF
37. **How does `reminderJob.js` prevent duplicate notifications across restarts?** Atomic `findOneAndUpdate` with `triggeredOffsets: { $ne: offset }` + `$addToSet`, backed by a unique index on `Notification.uniqueKey`.
38. **Why run `tesseract.js` in the browser?** Keeps sensitive bill images local to the user's device and avoids heavy CPU load on a free-tier Node server.
39. **Why require user confirmation for OCR output?** OCR can misread characters/totals; unverified output must never be saved silently as fact.
40. **How does `aiComplaintService.js` protect against prompt injection?** Minimizes fields, frames user text as untrusted JSON data, instructs the model not to invent facts, and provides a deterministic template fallback.
41. **What does SHA-256 verification prove—and what does it NOT prove?** It proves byte-level consistency with the version originally uploaded to ProofNest; it does not prove a paper document wasn't edited before scanning.
42. **How does `pdfReportService.js` add page numbers?** Uses `PDFKit` with `bufferPages: true` and loops over `doc.bufferedPageRange()` at the end to stamp `Page X of Y`.
43. **How does `completenessService.js` work?** Checks whether expected document types (e.g., `rental_agreement`, `deposit_receipt`, `before`/`after` photos) and timeline events exist for the dispute category.

### Testing, Performance & Deployment
44. **What did your Vitest + Supertest suite verify?** Auth cookies, password reset, category validation, magic-byte rejection, GridFS upload/hash, IDOR blocking, idempotent reminders, AI fallback, PDF export, and share link limits/revocation.
45. **How do you prevent `rateLimit` from breaking automated tests?** `rateLimiters.js` sets `skip: () => env.isTest`.
46. **How is pagination implemented?** `listRecords` and `listDocuments` use `.skip((page - 1) * limit).limit(limit)` and return `totalPages`.
47. **How do you deploy ProofNest on free tiers?** Frontend on Vercel (`VITE_API_URL`), backend on Render/Railway, database + GridFS on MongoDB Atlas M0.
48. **What happens to `node-cron` if Render free tier sleeps?** Reminders catch up automatically via the startup `processDueReminders()` call when the server wakes.
49. **What is the main trade-off of using GridFS vs AWS S3?** GridFS eliminates external storage accounts/credentials and keeps everything inside MongoDB Atlas, at the trade-off of sharing the Atlas M0 512 MB storage quota.
50. **What would you add next for production scale?** ClamAV quarantine scanning on uploads, Redis-backed distributed rate limiting, and S3/R2 offloading if file volume exceeds Atlas tiers.
