import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Recursively remove MongoDB operator keys ($...) and dotted keys to prevent NoSQL injection.
 */
function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripDangerousKeys(val);
    }
    return clean;
  }
  return value;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripDangerousKeys(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripDangerousKeys(req.params);
  }
  next();
}

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests.
 * Verifies Origin/Referer against allowed clientUrl in non-test environments when cookies are present.
 */
export function csrfOriginCheck(req, _res, next) {
  if (env.isTest) return next();
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  // Only enforce when request carries auth cookies
  const hasAuthCookie = Boolean(req.cookies?.pn_access || req.cookies?.pn_refresh);
  if (!hasAuthCookie) return next();

  const origin = req.get('origin');
  const referer = req.get('referer');
  const allowedOrigins = String(env.clientUrl || '')
    .split(',')
    .map((u) => {
      try {
        return new URL(u.trim()).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (origin) {
    if (!allowedOrigins.includes(origin)) {
      return next(new AppError('Invalid request origin.', 403, 'CSRF_ORIGIN_MISMATCH'));
    }
    return next();
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.includes(refOrigin)) {
        return next(new AppError('Invalid request referer.', 403, 'CSRF_REFERER_MISMATCH'));
      }
      return next();
    } catch {
      return next(new AppError('Invalid referer header.', 403, 'CSRF_INVALID_REFERER'));
    }
  }

  return next();
}
