import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userLogin?: string;
}

const JWT_SECRET = process.env.JWT_SECRET || 'slopwatch-dev-secret-change-in-production';

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authorization token required',
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; userLogin: string };
    req.userId = decoded.userId;
    req.userLogin = decoded.userLogin;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token',
    });
  }
}

export function generateToken(userId: string, userLogin: string): string {
  return jwt.sign(
    { userId, userLogin },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}
