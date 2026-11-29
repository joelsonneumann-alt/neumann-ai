import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();
const schema = z.object({
  customer_id: z.string().uuid(),
  vehicle_id: z.string().uuid(),
  service_category: z.string().min(2).max(80),
  customer_complaint: z.string().min(2).max(10000),
  mileage_in_km: z.number().int().nonnegative().optional(),
  assigned_to: z.string().uuid().optional()
});

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT so.id, so.os_number, so.status, so.service_category, so.received_at,
              c.full_name AS customer_name, v.make, v.model, v.plate
       FROM service_orders so
       JOIN customers c ON c.id = so.customer_id
       JOIN vehicles v ON v.id = so.vehicle_id
       ORDER BY so.received_at DESC LIMIT 200`
    );
    res.json({ service_orders: result.rows });
  } catch (error) { next(error); }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.', details: parsed.error.flatten() });
    const d = parsed.data;
    const vehicleCheck = await pool.query(
      'SELECT 1 FROM vehicles WHERE id = $1 AND customer_id = $2',
      [d.vehicle_id, d.customer_id]
    );
    if (vehicleCheck.rowCount === 0) return res.status(400).json({ error: 'O veículo não pertence ao cliente informado.' });

    const result = await pool.query(
      `INSERT INTO service_orders
       (customer_id, vehicle_id, service_category, customer_complaint, mileage_in_km, assigned_to, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, os_number, status, service_category, received_at`,
      [d.customer_id, d.vehicle_id, d.service_category, d.customer_complaint,
       d.mileage_in_km ?? null, d.assigned_to ?? null, (req as any).user?.id ?? null]
    );
    await pool.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id)
       VALUES ($1,'service_order.created','service_order',$2)`,
      [(req as any).user?.id ?? null, result.rows[0].id]
    );
    res.status(201).json({ service_order: result.rows[0] });
  } catch (error) { next(error); }
});

// Atualização de status restrita a administradores; regras de aprovação
// financeira/comercial serão adicionadas em uma migration específica.
router.patch('/:id/status', authenticate, allowRoles('owner_admin', 'operational_admin'), async (req, res, next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id);
    const status = z.enum([
      'received','technical_evaluation','quote_preparation','awaiting_customer_approval',
      'awaiting_internal_approval','approved','in_progress','quality_check',
      'ready_for_delivery','delivered','cancelled'
    ]).safeParse(req.body?.status);
    if (!id.success || !status.success) return res.status(400).json({ error: 'Identificador ou status inválido.' });
    const result = await pool.query(
      `UPDATE service_orders SET status = $1, updated_at = NOW(),
       delivered_at = CASE WHEN $1 = 'delivered' THEN NOW() ELSE delivered_at END
       WHERE id = $2 RETURNING id, os_number, status`,
      [status.data, id.data]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Ordem de serviço não encontrada.' });
    await pool.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, details)
       VALUES ($1,'service_order.status_changed','service_order',$2,$3::jsonb)`,
      [(req as any).user?.id ?? null, id.data, JSON.stringify({ status: status.data })]
    );
    res.json({ service_order: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
