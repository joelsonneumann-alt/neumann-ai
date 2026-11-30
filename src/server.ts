
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import customerRoutes from './routes/Customers.js';
import vehicleRoutes from './routes/Vehicles.js';
import orderRoutes from './routes/Orders.js';

dotenv.config();

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : false
}));

app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) => {
  res.status(200).send(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>NEUMANN AI — Augusto</title>
      <style>
        body { font-family: sans-serif; background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; padding: 16px; }
        .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 24px; max-width: 420px; width: 100%; }
        h1 { margin: 0 0 8px; font-size: 1.4rem; color: #38bdf8; }
        p { color: #cbd5e1; line-height: 1.5; }
        .badge { display: inline-block; background: #065f46; color: #6ee7b7; padding: 4px 10px; border-radius: 999px; font-size: 0.85rem; font-weight: bold; }
        a { color: #38bdf8; text-decoration: none; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="badge">● Online</span>
        <h1>NEUMANN AI — Assistente Augusto</h1>
        <p>Neumann Renovadora de Veículos — Backend operacional.</p>
        <p><a href="/health">Verificar status (/health)</a></p>
      </div>
    </body>
    </html>
  `);
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'NEUMANN AI',
    assistant: 'Augusto'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/orders', orderRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada.'
  });
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NEUMANN AI iniciado na porta ${PORT}`);
});

export default app;
