import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const schema = z.object({
  customer_id: z.string().uuid(),
  make: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(100),
  model_year: z.number().int().min(1900).max(2100).optional(),
  manufacture_year: z.number().int().min(1900).max(2100).optional(),
  version: z.string().max(100).optional(),
  plate: z.string().max(10).optional(),
  color: z.string().max(50).optional(),
  mileage_km: z.number().int().nonnegative().optional()
});

// Consultar veículos
router.get('/', authenticate, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT v.id, v.customer_id,
              c.full_name AS customer_name,
              v.make, v.model, v.model_year,
              v.plate, v.color, v.mileage_km
       FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       ORDER BY v.created_at DESC
       LIMIT 200`
    );

    return res.json({
      vehicles: result.rows
    });
  } catch (error) {
    next(error);
  }
});

// Cadastrar veículo
router.post('/', authenticate, async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Dados inválidos.',
        details: parsed.error.flatten()
      });
    }

    const d = parsed.data;

    const customerCheck = await pool.query(
      'SELECT 1 FROM customers WHERE id = $1',
      [d.customer_id]
    );

    if (customerCheck.rowCount === 0) {
      return res.status(404).json({
        error: 'Cliente não encontrado.'
      });
    }

    const result = await pool.query(
      `INSERT INTO vehicles
       (
         customer_id, make, model, model_year,
         manufacture_year, version, plate,
         color, mileage_km
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING
         id, customer_id, make, model,
         model_year, plate, color, mileage_km`,
      [
        d.customer_id,
        d.make,
        d.model,
        d.model_year ?? null,
        d.manufacture_year ?? null,
        d.version ?? null,
        d.plate ?? null,
        d.color ?? null,
        d.mileage_km ?? null
      ]
    );

    return res.status(201).json({
      vehicle: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;
