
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

// =====================================
// CONFIGURAÇÕES DE SEGURANÇA
// =====================================

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'script-src': ["'self'", "'unsafe-inline'"],
      'style-src': ["'self'", "'unsafe-inline'"]
    }
  }
}));

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0
    ? allowedOrigins
    : true
}));

// =====================================
// RECEBIMENTO DE DADOS
// =====================================

app.use(express.json({ limit: '1mb' }));

app.use(express.urlencoded({
  extended: true,
  limit: '1mb'
}));

// =====================================
// PAINEL ADMINISTRATIVO
// =====================================

const painelPath = resolve(process.cwd(), 'painel');
const indexPath = resolve(painelPath, 'index.html');

// Página principal
app.get('/', (_req: Request, res: Response, next: NextFunction) => {
  res.sendFile(indexPath, error => {
    if (error) next(error);
  });
});

// Arquivos CSS, JS e imagens
app.use(express.static(painelPath));

// =====================================
// IDENTIFICAÇÃO DA API
// =====================================

app.get('/api', (_req: Request, res: Response) => {
  res.json({
    status: 'online',
    service: 'NEUMANN AI',
    version: '1.0.0',
    modules: [
      'authentication',
      'customers',
      'vehicles',
      'orders'
    ]
  });
});

// =====================================
// VERIFICAÇÃO DO SERVIDOR E BANCO
// =====================================

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');

    res.status(200).json({
      status: 'ok',
      service: 'neumann-ai-api',
      database: 'connected'
    });

  } catch (error) {
    console.error('Erro no banco de dados:', error);

    res.status(503).json({
      status: 'error',
      service: 'neumann-ai-api',
      database: 'unavailable'
    });
  }
});

// =====================================
// ROTAS DOS MÓDULOS
// =====================================

// AUTENTICAÇÃO
app.use('/api/auth', authRoutes);

// CLIENTES
app.use('/api/customers', customerRoutes);

// VEÍCULOS
app.use('/api/vehicles', vehicleRoutes);

// ORDENS DE SERVIÇO
app.use('/api/orders', orderRoutes);

// =====================================
// ROTA NÃO ENCONTRADA
// =====================================

app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: 'Rota não encontrada.',
    path: req.originalUrl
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

  if (res.headersSent) return;

  res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor.'
  });
});

// =====================================
// INICIALIZAÇÃO
// =====================================

const server = app.listen(PORT, () => {
  console.log('=================================');
  console.log('NEUMANN AI - SERVIDOR INICIADO');
  console.log(`Porta: ${PORT}`);
  console.log('Painel administrativo: disponível');
  console.log('API: disponível');
  console.log('Augusto: backend iniciado');
  console.log('=================================');
});

// =====================================
// ENCERRAMENTO CONTROLADO
// =====================================

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log('Encerrando servidor NEUMANN AI...');

  server.close(async () => {
    try {
      await pool.end();
      console.log('Banco de dados encerrado.');
      process.exit(0);
    } catch (error) {
      console.error('Erro ao encerrar banco:', error);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
