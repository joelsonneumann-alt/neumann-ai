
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

// Segurança HTTP.
// Permite os estilos e scripts já existentes no painel HTML.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'script-src': ["'self'", "'unsafe-inline'"],
      'style-src': ["'self'", "'unsafe-inline'"]
    }
  }
}));

// Configuração CORS
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0
    ? allowedOrigins
    : true
}));

// Recebimento de dados
app.use(express.json({
  limit: '1mb'
}));

app.use(express.urlencoded({
  extended: true,
  limit: '1mb'
}));

// =====================================
// PAINEL ADMINISTRATIVO NEUMANN AI
// =====================================

// Localização da pasta painel
const painelPath = resolve(process.cwd(), 'painel');

// Disponibiliza painel/index.html na página inicial
app.use(express.static(painelPath));

// =====================================
// VERIFICAÇÃO DO SERVIDOR E BANCO
// =====================================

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

// =====================================
// ROTAS DA API
// =====================================

// Autenticação
app.use('/api/auth', authRoutes);

// Clientes
app.use('/api/customers', customerRoutes);

// Veículos
app.use('/api/vehicles', vehicleRoutes);

// Ordens de serviço
app.use('/api/orders', orderRoutes);

// =====================================
// ROTA NÃO ENCONTRADA
// =====================================

app.use((_req: Request, res: Response) => {
  return res.status(404).json({
    error: 'Rota não encontrada.'
  });
});

// =====================================
// TRATAMENTO DE ERROS
// =====================================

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

// =====================================
// INICIALIZAÇÃO
// =====================================

app.listen(PORT, () => {
  console.log(
    `NEUMANN AI iniciada na porta ${PORT}`
  );

  console.log(
    'Painel administrativo disponível.'
  );

  console.log(
    'Augusto: backend iniciado.'
  );
});

// =====================================
// ENCERRAMENTO CONTROLADO
// =====================================

process.on('SIGTERM', async () => {
  console.log('Encerrando servidor NEUMANN AI...');

  await pool.end();

  process.exit(0);
});
