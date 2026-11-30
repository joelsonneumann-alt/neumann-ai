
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

// Ajustado para permitir scripts inline do painel no mesmo domínio sem quebrar rotas da API
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((item) => item.trim())
      : true,
  })
);

app.use(express.json({ limit: '2mb' }));

const painelHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEUMANN AI — Augusto</title>
  <style>
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; }
    body { margin: 0; background: #0f172a; color: #f8fafc; padding: 16px; }
    .wrap { max-width: 780px; margin: 0 auto; }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    .title { margin: 0; font-size: 1.3rem; color: #38bdf8; }
    .sub { margin: 2px 0 0; font-size: 0.85rem; color: #94a3b8; }
    .status-pill { background: #065f46; color: #6ee7b7; padding: 5px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: bold; }
    .status-pill.err { background: #7f1d1d; color: #fca5a5; }
    .nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .nav-btn { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; padding: 9px 14px; border-radius: 8px; cursor: pointer; font-size: 0.9rem; }
    .nav-btn.active { background: #0284c7; color: #ffffff; border-color: #0284c7; font-weight: bold; }
    .box { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 18px; margin-bottom: 16px; }
    .hidden { display: none; }
    h2 { margin: 0 0 10px; font-size: 1.1rem; color: #f1f5f9; }
    label { display: block; margin-top: 10px; margin-bottom: 4px; font-size: 0.85rem; color: #cbd5e1; }
    input, select, textarea { width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #f8fafc; font-size: 0.95rem; }
    .btn-main { width: 100%; margin-top: 14px; padding: 11px; border: none; border-radius: 8px; background: #16a34a; color: #fff; font-weight: bold; font-size: 0.95rem; cursor: pointer; }
    .btn-sec { padding: 7px 12px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #e2e8f0; cursor: pointer; font-size: 0.82rem; }
    .row-head { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 12px; border-top: 1px solid #334155; }
    .list-item { padding: 12px 0; border-bottom: 1px solid #293548; display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
    .feedback { margin-top: 12px; padding: 10px; border-radius: 8px; background: #0f172a; border: 1px solid #334155; font-size: 0.88rem; white-space: pre-wrap; }
    .muted { color: #94a3b8; font-size: 0.88rem; }
    a.link { color: #38bdf8; text-decoration: none; font-size: 0.88rem; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <h1 class="title">NEUMANN AI — Assistente Augusto</h1>
        <p class="sub">Neumann Renovadora de Veículos • <a class="link" href="/health" target="_blank">Ver JSON /health</a></p>
      </div>
      <span id="augusto-status" class="status-pill">Verificando...</span>
    </div>

    <div class="nav">
      <button class="nav-btn active" data-tela="inicio">1. Augusto</button>
      <button class="nav-btn" data-tela="login">2. Login</button>
      <button class="nav-btn" data-tela="clientes">3. Clientes</button>
      <button class="nav-btn" data-tela="veiculos">4. Veículos</button>
      <button class="nav-btn" data-tela="os">5. Ordens de Serviço</button>
    </div>

    <!-- TELA 1: INÍCIO / AUGUSTO -->
    <section id="tela-inicio" class="box">
      <h2>Central do Assistente Augusto</h2>
      <p class="muted">Acompanhe o status do servidor e avance para o login e cadastros operacionais da oficina.</p>
      <div id="token-resumo" class="feedback">Sessão: sem token salvo. Vá na aba "2. Login" para entrar.</div>
      <button class="btn-main" id="ir-login">Avançar para Login</button>
    </section>

    <!-- TELA 2: LOGIN -->
    <section id="tela-login" class="box hidden">
      <h2>Entrar no Sistema</h2>
      <label for="email">E-mail</label>
      <input id="email" type="email" autocomplete="username" placeholder="seu-email@dominio.com" />

      <label for="password">Senha</label>
      <input id="password" type="password" autocomplete="current-password" placeholder="Sua senha" />

      <button class="btn-main" id="btn-entrar">Entrar</button>
      <div id="login-retorno" class="feedback hidden"></div>
    </section>

    <!-- TELA 3: CLIENTES -->
    <section id="tela-clientes" class="box hidden">
      <h2>Clientes</h2>
      <label for="cli-nome">Nome completo</label>
      <input id="cli-nome" type="text" placeholder="Ex.: João da Silva" />

      <label for="cli-fone">Telefone / WhatsApp</label>
      <input id="cli-fone" type="text" placeholder="Ex.: (42) 99999-9999" />

      <button class="btn-main" id="btn-salvar-cliente">Cadastrar Cliente</button>

      <div class="row-head">
        <strong>Clientes cadastrados</strong>
        <button class="btn-sec" id="btn-atualizar-clientes">Atualizar</button>
      </div>
      <div id="lista-clientes"><p class="muted">Clique em Atualizar para carregar.</p></div>
    </section>

    <!-- TELA 4: VEÍCULOS -->
    <section id="tela-veiculos" class="box hidden">
      <h2>Veículos</h2>
      <label for="vei-cliente-id">ID do Cliente (UUID)</label>
      <input id="vei-cliente-id" type="text" placeholder="Cole o ID do cliente" />

      <label for="vei-marca">Marca</label>
      <input id="vei-marca" type="text" placeholder="Ex.: Kia" />

      <label for="vei-modelo">Modelo</label>
      <input id="vei-modelo" type="text" placeholder="Ex.: Sportage 2.0 16V EX" />

      <label for="vei-placa">Placa</label>
      <input id="vei-placa" type="text" placeholder="Ex.: ABC1D23" />

      <label for="vei-ano">Ano</label>
      <input id="vei-ano" type="number" placeholder="Ex.: 2010" />

      <button class="btn-main" id="btn-salvar-veiculo">Cadastrar Veículo</button>

      <div class="row-head">
        <strong>Veículos cadastrados</strong>
        <button class="btn-sec" id="btn-atualizar-veiculos">Atualizar</button>
      </div>
      <div id="lista-veiculos"><p class="muted">Clique em Atualizar para carregar.</p></div>
    </section>

    <!-- TELA 5: ORDENS DE SERVIÇO -->
    <section id="tela-os" class="box hidden">
      <h2>Ordens de Serviço</h2>
      <label for="os-cliente-id">ID do Cliente (UUID)</label>
      <input id="os-cliente-id" type="text" placeholder="Cole o ID do cliente" />

      <label for="os-veiculo-id">ID do Veículo (UUID)</label>
      <input id="os-veiculo-id" type="text" placeholder="Cole o ID do veículo" />

      <label for="os-categoria">Categoria do serviço</label>
      <input id="os-categoria" type="text" placeholder="Ex.: funilaria, pintura, mecanica, diagnostico" />

      <label for="os-queixa">Relato / Serviço solicitado</label>
      <textarea id="os-queixa" rows="3" placeholder="Descreva o serviço ou defeito"></textarea>

      <button class="btn-main" id="btn-salvar-os">Abrir Ordem de Serviço</button>

      <div class="row-head">
        <strong>Ordens abertas</strong>
        <button class="btn-sec" id="btn-atualizar-os">Atualizar</button>
      </div>
      <div id="lista-os"><p class="muted">Clique em Atualizar para carregar.</p></div>
    </section>
  </div>

  <script>
    const TOKEN_KEY = 'neumann_jwt_token';

    function getToken() {
      return localStorage.getItem(TOKEN_KEY) || '';
    }

    function setToken(token) {
      localStorage.setItem(TOKEN_KEY, token);
      atualizarResumoSessao();
    }

    function atualizarResumoSessao() {
      const temToken = Boolean(getToken());
      const resumo = document.getElementById('token-resumo');
      resumo.textContent = temToken
        ? 'Sessão ativa: token JWT salvo. Você já pode usar Clientes, Veículos e Ordens de Serviço.'
        : 'Sessão: sem token salvo. Vá na aba "2. Login" para entrar.';
    }

    function mostrarTela(nomeTela) {
      document.querySelectorAll('.nav-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tela === nomeTela);
      });
      document.querySelectorAll('section[id^="tela-"]').forEach((sec) => {
        sec.classList.toggle('hidden', sec.id !== 'tela-' + nomeTela);
      });
    }

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => mostrarTela(btn.dataset.tela));
    });

    document.getElementById('ir-login').addEventListener('click', () => mostrarTela('login'));

    async function chamarApi(rota, opcoes = {}) {
      const token = getToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(opcoes.headers || {}),
      };
      const resp = await fetch(rota, { ...opcoes, headers });
      const dados = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(dados.error || dados.message || 'Erro ' + resp.status);
      }
      return dados;
    }

    (async function verificarStatus() {
      const pill = document.getElementById('augusto-status');
      try {
        const resp = await fetch('/health');
        if (!resp.ok) throw new Error('Falha');
        pill.textContent = '● Augusto Online';
        pill.classList.remove('err');
      } catch {
        pill.textContent = '● Sem conexão';
        pill.classList.add('err');
      }
      atualizarResumoSessao();
    })();

    // Login
    document.getElementById('btn-entrar').addEventListener('click', async () => {
      const box = document.getElementById('login-retorno');
      box.classList.remove('hidden');
      box.textContent = 'Autenticando...';
      try {
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const dados = await chamarApi('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        if (dados.token) {
          setToken(dados.token);
        }
        box.textContent = 'Login realizado com sucesso! Perfil: ' + (dados.user?.role || 'autenticado');
      } catch (err) {
        box.textContent = 'Erro no login: ' + err.message;
      }
    });

    // Clientes
    async function carregarClientes
