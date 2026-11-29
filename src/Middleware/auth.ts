
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type UserRole =
  | 'owner_admin'
  | 'operational_admin'
  | 'technician'
  | 'augusto';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
  };
}

const allowedRoles: UserRole[] = [
  'owner_admin',
  'operational_admin',
  'technician',
  'augusto'
];

export function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Token de autenticação não fornecido.'
    });
    return;
  }

  const token = authorization.split(' ')[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      error: 'JWT_SECRET não configurado.'
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === 'string' ||
      typeof decoded.id !== 'string' ||
      !allowedRoles.includes(decoded.role as UserRole)
    ) {
      res.status(401).json({
        error: 'Token inválido.'
      });
      return;
    }

    req.user = {
      id: decoded.id,
      role: decoded.role as UserRole
    };

    next();
  } catch {
    res.status(401).json({
      error: 'Token inválido ou expirado.'
    });
  }
}
