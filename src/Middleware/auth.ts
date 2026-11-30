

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
  sub?: unknown;
  role?: unknown;
  iat?: unknown;
  exp?: unknown;
}

const allowedRoles: readonly UserRole[] = [
  'owner_admin',
  'operational_admin',
  'technician',
  'augusto'
];

const JWT_ALGORITHM = 'HS256' as const;
const JWT_MAX_AGE = '8h';
const JWT_CLOCK_TOLERANCE_SECONDS = 5;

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

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    res.status(500).json({
      error: 'Configuração de segurança incompleta.'
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: [JWT_ALGORITHM],
      maxAge: JWT_MAX_AGE,
      clockTolerance: JWT_CLOCK_TOLERANCE_SECONDS
    });

    if (typeof decoded === 'string') {
      res.status(401).json({
        error: 'Token inválido.'
      });
      return;
    }

    const payload = decoded as JwtPayload;
    const now = Math.floor(Date.now() / 1000);

    if (
      typeof payload.sub !== 'string' ||
      payload.sub.trim().length === 0 ||
      typeof payload.role !== 'string' ||
      !allowedRoles.includes(payload.role as UserRole) ||
      typeof payload.iat !== 'number' ||
      !Number.isFinite(payload.iat) ||
      payload.iat > now + JWT_CLOCK_TOLERANCE_SECONDS ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= payload.iat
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
