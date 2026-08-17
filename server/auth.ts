import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'worktime-secret-key-change-in-production';

export interface AuthRequest extends Request {
  user?: { name: string; isAdmin: boolean };
}

export function generateToken(name: string, isAdmin: boolean): string {
  return jwt.sign({ name, isAdmin }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { name: string; isAdmin: boolean } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { name: string; isAdmin: boolean };
  } catch {
    return null;
  }
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }

  req.user = payload;
  next();
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) {
    res.status(403).json({ error: 'Admin required' });
    return;
  }
  next();
}
