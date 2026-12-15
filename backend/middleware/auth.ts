import type { NextFunction, Request, Response } from 'express';
import { repo } from '../services/repository.ts';
import type { UserRecord } from '../types.ts';
import { verifyToken } from '../utils/security.ts';

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const payload = verifyToken(token);
    const user = await repo.findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }
    if (user.isBlocked) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (token) {
      const payload = verifyToken(token);
      const user = await repo.findUserById(payload.sub);
      if (user && !user.isBlocked) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}
