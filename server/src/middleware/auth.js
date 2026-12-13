import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const cookieToken = req.cookies?.pn_access;
  const authHeader = req.get('authorization');
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  const token = cookieToken || bearerToken;
  if (!token) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const decoded = jwt.verify(token, env.jwtAccessSecret);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new AppError('Account no longer exists.', 401, 'UNAUTHORIZED');
  }

  if (decoded.tv !== user.tokenVersion) {
    throw new AppError('Session has been revoked. Please log in again.', 401, 'SESSION_REVOKED');
  }

  req.user = user;
  next();
});
