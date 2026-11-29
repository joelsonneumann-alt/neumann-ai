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

export function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ')
    ? header.slice(7)
    : undefined;

  if (!token) {
    return res.status(401).json({
      error: 'Autenticação necessária.'
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    return res.status(500).json({
      error: 'JWT_SECRET não configurado com segurança.'
    });
  }

  try {
    const payload = jwt.verify(token, secret) as {
      sub: string;
      role: UserRole;
    };

    req.user = {
      id: payload.sub,
      role: payload.role
    };

    next();
  } catch {
    return res.status(401).json({
      error: 'Token inválido ou expirado.'
    });
  }
}

export function allowRoles(...roles: UserRole[]) {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Você não tem permissão para esta ação.'
      });
    }

    next();
  };
}
