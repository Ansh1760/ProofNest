# ProofNest Security Architecture & Threat Model

## 1. Implemented Security Controls

| Control Area | Implementation |
|---|---|
| **Password Storage** | `bcryptjs` with configurable `BCRYPT_ROUNDS` (12 in dev/prod) |
| **Session & Cookies** | Short-lived JWT access token (`pn_access`) + rotating opaque refresh token (`pn_refresh`) in `HttpOnly`, `SameSite` cookies; zero `localStorage` tokens |
| **Token Theft Detection** | Refresh token family tracking (`familyId`); reuse revokes the entire session family; `tokenVersion` supports instant logout-all-devices |
| **CSRF Defense** | `SameSite` cookies + `csrfOriginCheck` middleware verifying `Origin`/`Referer` against `CLIENT_URL` on state-changing cookie requests |
| **NoSQL Injection** | `sanitizeRequest` middleware recursively strips `$` and `.` keys from `req.body`, `req.query`, `req.params` |
| **IDOR / BOLA Prevention** | Every resource query scopes by `{ _id, ownerId: req.user._id }` on the backend |
| **Rate Limiting** | `express-rate-limit` on `/api/auth/*` (20 req/15m), `/api/shared/*` (60 req/15m), and `/api/*` (300 req/15m) |
| **Security Headers** | `helmet` with CSP and `X-Content-Type-Options: nosniff` on GridFS file streams |
| **File Upload Validation** | Magic-byte header inspection (`detectMagicMimeType`), extension matching, filename sanitization, per-file size limit, per-user storage quota |
| **Shared Link Security** | 24-byte random tokens stored as SHA-256 hashes, expiration enforcement, optional bcrypt password, download limits, revocation, access history |
| **Audit Logging** | `AuditLog` records auth events, uploads, deletions, integrity checks, AI drafts, PDF exports, and share link actions |

## 2. Verified Security Tests

Automated Vitest + Supertest tests in `server/src/tests/proofnest.test.js` verify:
- Spoofed `.pdf` files containing `<script>` tags are rejected with `400 INVALID_FILE_CONTENT`.
- Unauthenticated requests to private GridFS file endpoints return `401`.
- User B cannot view, download, verify, or delete User A's records or documents (`404`).
- SHA-256 mismatch is detected when stored hash metadata diverges from GridFS bytes.
- Shared links enforce password verification, `maxDownloads`, and immediate `410` after revocation.

## 3. Remaining Risks & Production Requirements

1. **Antivirus / Malware Scanning:** Uploaded files are not scanned by ClamAV or a quarantine sandbox in this setup. Before high-risk public production use, add an async quarantine + malware scan step before marking documents available.
2. **HTTPS Enforcement:** Enable HTTPS at the reverse proxy (Vercel / Render / Railway) so `Secure` cookies (`NODE_ENV=production`) are transmitted exclusively over TLS.
3. **Secret Management:** Generate strong 32+ character random values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in production environment variables.
