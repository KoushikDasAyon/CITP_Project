// Authentication middleware (requirement 2-D.6).
// The client sends:  Authorization: Bearer <token>
import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../services/authService';
import { unauthorized } from '../utils/errors';

declare global {
  namespace Express {
    interface Request { userId?: number }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  const userId = scheme === 'Bearer' && token ? verifyToken(token) : null;
  if (userId === null) return next(unauthorized('Missing or invalid token'));
  req.userId = userId;   // handlers after this can trust req.userId
  next();
}
