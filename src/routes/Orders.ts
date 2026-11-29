
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import {
  authenticate,
  allowRoles,
  type AuthRequest
} from '../Middleware/auth.js';

const router = Router();

const schema = z.object({
  customer_id: z.string().uuid(),
  vehicle_id: z.string().uuid(),
  service_category: z.string().trim().min(2).max(80),
  customer_complaint: z.string().trim().min(2).max(10000),
  mileage_in_km: z.number().int().nonnegative().optional(),
  assigned_to: z.string().uuid().optional()
});

const statusSchema = z.enum([
  'received',
  'technical_evaluation',
  'quote_preparation',
  'awaiting_customer_approval',
  'awaiting_internal_approval',
  'approved',
  'in_progress',
  'quality_check',
  'ready_for_delivery',
  'delivered',
  'cancelled'
]);

// Consultar ordens de serviço
router.get('/', authenticate, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         so.id,
         so.os_number,
         so.status,
         so.service_category,
         so.received_at,
         c.full_name AS customer_name,
         v.make,
         v.model,
         v.plate
       FROM service_orders so
       JOIN customers c ON c.id = so.customer_id
       JOIN vehicles v ON v.id = so.vehicle_id
       ORDER BY so.received_at DESC
       LIMIT 200`
    );

    return res.json({
      service_orders: result.rows
    });
  } catch (error) {
    return next(error);
  }
});

// Criar ordem de serviço
router.post('/', authenticate, async (
  req: AuthRequest,
  res,
  next
) => {
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Dados inválidos.',
      details: parsed.error.flatten()
    });
  }

  const d = parsed.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const vehicleCheck = await client.query(
      `SELECT 1
       FROM vehicles
       WHERE id = $1 AND customer_id = $2`,
      [d.vehicle_id, d.customer_id]
    );

    if (vehicleCheck.rowCount === 0) {
      await client.query('ROLLBACK');

      return res.status(400).json({
        error: 'O veículo não pertence ao cliente informado.'
      });
    }

    if (d.assigned_to) {
      const userCheck = await client.query(
        `SELECT 1
         FROM app_users
         WHERE id = $1 AND is_active = TRUE`,
        [d.assigned_to]
      );

      if (userCheck.rowCount === 0) {
        await client.query('ROLLBACK');

        return res.status(400).json({
          error: 'Responsável não encontrado ou inativo.'
        });
      }
    }

    const result = await client.query(
      `INSERT INTO service_orders (
         customer_id,
         vehicle_id,
         service_category,
         customer_complaint,
         mileage_in_km,
         assigned_to,
         created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING
         id,
         os_number,
         status,
         service_category,
         received_at`,
      [
        d.customer_id,
        d.vehicle_id,
        d.service_category,
        d.customer_complaint,
        d.mileage_in_km ?? null,
        d.assigned_to ?? null,
        req.user?.id ?? null
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (
         actor_user_id,
         action,
         entity_type,
         entity_id
       )
       VALUES ($1, $2, $3, $4)`,
      [
        req.user?.id ?? null,
        'service_order.created',
        'service_order',
        result.rows[0].id
      ]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      service_order: result.rows[0]
    });
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Mantém o erro original.
    }

    return next(error);
  } finally {
    client.release();
  }
});

// Atualizar status: somente administradores
router.patch(
  '/:id/status',
  authenticate,
  allowRoles('owner_admin', 'operational_admin'),
  async (req: AuthRequest, res, next) => {
    const id = z.string().uuid().safeParse(req.params.id);
    const status = statusSchema.safeParse(req.body?.status);

    if (!id.success || !status.success) {
      return res.status(400).json({
        error: 'Identificador ou status inválido.'
      });
    }

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE service_orders
         SET status = $1,
             updated_at = NOW(),
             delivered_at =
               CASE
                 WHEN $1 = 'delivered' THEN NOW()
                 ELSE delivered_at
               END
         WHERE id = $2
         RETURNING id, os_number, status`,
        [status.data, id.data]
      );

      if (result.rowCount === 0) {
        await client.query('ROLLBACK');

        return res.status(404).json({
          error: 'Ordem de serviço não encontrada.'
        });
      }

      await client.query(
        `INSERT INTO audit_logs (
           actor_user_id,
           action,
           entity_type,
           entity_id,
           details
         )
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          req.user?.id ?? null,
          'service_order.status_changed',
          'service_order',
          id.data,
          JSON.stringify({
            new_status: status.data
          })
        ]
      );

      await client.query('COMMIT');

      return res.json({
        service_order: result.rows[0]
      });
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Mantém o erro original.
      }

      return next(error);
    } finally {
      client.release();
    }
  }
);

export default router;
