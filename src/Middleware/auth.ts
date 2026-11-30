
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

interface JwtPayload {
  sub?: string;
  role?: string;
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

  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Token de autenticação não fornecido.'
    });
    return;
  }

  const token = authorization.slice(7).trim();
  const secret = process.env.JWT_SECRET;

  if (!token) {
    res.status(401).json({
      error: 'Token vazio.'
    });
    return;
  }

  if (!secret || secret.length < 32) {
    res.status(500).json({
      error: 'Configuração de segurança incompleta.'
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret);

    if (typeof decoded === 'string') {
      res.status(401).json({
        error: 'Token inválido.'
      });
      return;
    }

    const payload = decoded as JwtPayload;

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.role !== 'string' ||
      !allowedRoles.includes(payload.role as UserRole)
    ) {
      res.status(401).json({
        error: 'Token inválido.'
      });
      return;
    }

    req.user = {
      id: payload.sub,
      role: payload.role as UserRole
    };

    next();
  } catch {
    res.status(401).json({
      error: 'Token inválido ou expirado.'
    });
  }
}

export function allowRoles(...roles: UserRole[]) {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Usuário não autenticado.'
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Permissão insuficiente.'
      });
      return;
    }

    next();
  };
}
