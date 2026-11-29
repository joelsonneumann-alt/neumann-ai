
import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200)
});

const allowedRoles = [
  'owner_admin',
  'operational_admin',
  'technician',
  'augusto'
] as const;

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'E-mail ou senha inválidos.'
      });
    }

    const { email, password } = parsed.data;

    const result = await pool.query(
      `SELECT id, email, password_hash, role, is_active
       FROM app_users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      return res.status(401).json({
        error: 'E-mail ou senha incorretos.'
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        error: 'E-mail ou senha incorretos.'
      });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        error: 'Perfil de usuário inválido.'
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
      return res.status(500).json({
        error: 'Configuração de segurança incompleta.'
      });
    }

    const token = jwt.sign(
      {
        role: user.role
      },
      secret,
      {
        subject: user.id,
        expiresIn: '8h'
      }
    );

    await pool.query(
      'UPDATE app_users SET last_login_at = NOW() WHERE id = $1',
      [user.id]
    );

    return res.json({
      message: 'Login realizado com sucesso.',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
