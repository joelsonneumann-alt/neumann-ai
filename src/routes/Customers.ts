import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import {
  authenticate,
  type AuthRequest
} from '../Middleware/auth.js';

const router = Router();

const customerSchema = z.object({
  full_name: z.string().trim().min(2).max(160),
  phone: z.string().max(32).optional().nullable(),
  email: z.string().email().max(254).optional().nullable(),
  preferred_contact: z.enum([
    'whatsapp',
    'phone',
    'email',
    'none'
  ]).optional(),
  marketing_opt_in: z.boolean().optional().default(false),
  notes: z.string().max(5000).optional().nullable()
});

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, phone, email,
              preferred_contact, marketing_opt_in, created_at
       FROM customers
       ORDER BY created_at DESC
       LIMIT 200`
    );

    res.json({
      customers: result.rows
    });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, async (
  req: AuthRequest,
  res,
  next
) => {
  try {
    const parsed = customerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Dados inválidos.',
        details: parsed.error.flatten()
      });
    }

    const d = parsed.data;

    const optInAt = d.marketing_opt_in
      ? new Date()
      : null;

    const result = await pool.query(
      `INSERT INTO customers
       (
         full_name,
         phone,
         email,
         preferred_contact,
         marketing_opt_in,
         marketing_opt_in_at,
         notes,
         created_by
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING
         id, full_name, phone, email,
         preferred_contact, marketing_opt_in, created_at`,
      [
        d.full_name,
        d.phone ?? null,
        d.email ?? null,
        d.preferred_contact ?? null,
        d.marketing_opt_in,
        optInAt,
        d.notes ?? null,
        req.user?.id ?? null
      ]
    );

    await pool.query(
      `INSERT INTO audit_logs
       (actor_user_id, action, entity_type, entity_id)
       VALUES ($1, 'customer.created', 'customer', $2)`,
      [req.user?.id ?? null, result.rows[0].id]
    );

    return res.status(201).json({
      customer: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;
