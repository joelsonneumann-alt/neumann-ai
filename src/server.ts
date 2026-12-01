import { resolve } from 'node:path';
import express, {
  type Request,
  type Response,
  type NextFunction
} from 'express';

import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import customerRoutes from './routes/Customers.js';
import vehicleRoutes from './routes/Vehicles.js';
import orderRoutes from './routes/Orders.js';

import { pool } from './db.js';

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT || 3000);

app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0
    ? allowedOrigins
    : true
}));

app.use(express.json({
  limit: '1mb'
}));

app.use(express.urlencoded({
  extended: true,
  limit: '1mb'
}));

// Verificação de saúde do servidor e banco
app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');

    return res.status(200).json({
      status: 'ok',
      service: 'neumann-ai-api',
      database: 'connected'
    });

  } catch (error) {
    console.error('Erro de conexão com banco:', error);

    return res.status(503).json({
      status: 'error',
      service: 'neumann-ai-api',
      database: 'unavailable'
    });
  }
});

// Rotas de autenticação
app.use('/api/auth', authRoutes);

// Cadastro e consulta de clientes
app.use('/api/customers', customerRoutes);

// Cadastro e consulta de veículos
app.use('/api/vehicles', vehicleRoutes);

// Ordens de serviço
app.use('/api/orders', orderRoutes);

// Rota para endpoints inexistentes
app.use((_req: Request, res: Response) => {
  return res.status(404).json({
    error: 'Rota não encontrada.'
  });
});

// Tratamento centralizado de erros
app.use((
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error('Erro interno:', error);

  return res.status(500).json({
    error: 'Erro interno do servidor.'
  });
});

// Inicialização
app.listen(PORT, () => {
  console.log(
    `NEUMANN AI API iniciada na porta ${PORT}`
  );

  console.log('Augusto: backend iniciado.');
});

// Encerramento controlado
process.on('SIGTERM', async () => {
  console.log('Encerrando servidor NEUMANN AI...');

  await pool.end();

  process.exit(0);
});
