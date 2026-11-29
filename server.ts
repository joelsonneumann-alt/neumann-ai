import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import vehicleRoutes from './routes/vehicles.js';
import orderRoutes from './routes/orders.js';
import { pool } from './db.js';

dotenv.config();
const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(helmet());
app.use(cors({ origin: (process.env.CORS_ORIGIN ?? '').split(',').filter(Boolean) }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', service: 'neumann-ai-api', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', service: 'neumann-ai-api', database: 'unavailable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/service-orders', orderRoutes);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Em produção, enviar detalhes técnicos somente ao log privado.
  console.error(err);
  res.status(500).json({ error: 'Erro interno. Tente novamente ou contate o administrador.' });
});

app.listen(port, () => {
  console.log(`NEUMANN AI API disponível na porta ${port}`);
});
