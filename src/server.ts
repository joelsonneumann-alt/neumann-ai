
const painelHtml = `<!DOCTYPE html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEUMANN AI — Neumann Renovadora de Veículos</title>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --card-2: #162033;
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #f59e0b;
      --accent-hover: #d97706;
      --border: #334155;
      --ok: #22c55e;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding: 16px;
    }
    .app {
      max-width: 960px;
      margin: 0 auto;
    }
    header {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 16px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .brand h1 {
      font-size: 1.25rem;
      color: var(--accent);
    }
    .brand p {
      font-size: 0.875rem;
      color: var(--muted);
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(34, 197, 94, 0.12);
      color: #86efac;
      border: 1px solid rgba(34, 197, 94, 0.35);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--ok);
    }
    .tabs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
      margin-bottom: 16px;
    }
    .tab-btn {
      background: var(--card);
      color: var(--muted);
      border: 1px solid var(--border);
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .tab-btn.active {
      background: var(--accent);
      color: #0f172a;
      border-color: var(--accent);
    }
    .panel {
      display: none;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .panel.active {
      display: block;
    }
    .panel h2 {
      font-size: 1.1rem;
      margin-bottom: 8px;
    }
    .panel p.desc {
      color: var(--muted);
      font-size: 0.9rem;
      margin-bottom: 16px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    label {
      display: block;
      font-size: 0.8rem;
      color: var(--muted);
      margin-bottom: 4px;
    }
    input, select, textarea {
      width: 100%;
      background: var(--card-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 0.9rem;
    }
    button.btn {
      background: var(--accent);
      color: #0f172a;
      border: none;
      border-radius: 8px;
      padding: 10px 16px;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }
    button.btn:hover {
      background: var(--accent-hover);
    }
    button.btn-secondary {
      background: transparent;
      color: var(--text);
      border: 1px solid var(--border);
    }
    .log-box {
      background: var(--card-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.82rem;
      color: #e2e8f0;
      white-space: pre-wrap;
      max-height: 280px;
      overflow-y: auto;
      margin-top: 12px;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
  </style>
</head>
<body>
  <div class="app">
    <header>
      <div class="brand">
        <h1>NEUMANN AI — Augusto</h1>
        <p>Neumann Renovadora de Veículos • Inácio Martins, PR</p>
      </div>
      <div class="status-pill">
        <span class="dot"></span>
        <span id="api-status">A verificar /health...</span>
      </div>
    </header>

    <nav class="tabs" aria-label="Navegação principal">
      <button class="tab-btn active" data-tab="augusto">Augusto</button>
      <button class="tab-btn" data-tab="login">Login</button>
      <button class="tab-btn" data-tab="clientes">Clientes</button>
      <button class="tab-btn" data-tab="veiculos">Veículos</button>
      <button class="tab-btn" data-tab="os">Ordens de Serviço</button>
    </nav>

    <section id="augusto" class="panel active">
      <h2>Assistente Executivo Augusto</h2>
      <p class="desc">Acompanhamento rápido do backend, diagnóstico e apoio operacional da oficina.</p>
      <div class="actions-row">
        <button class="btn" id="btn-check-health">Verificar /health</button>
        <button class="btn btn-secondary" id="btn-augusto-resumo">Resumo operacional</button>
      </div>
      <div class="log-box" id="augusto-output">Augusto pronto. Clique em "Verificar /health" para testar a API.</div>
    </section>

    <section id="login" class="panel">
      <h2>Acesso ao Sistema</h2>
      <p class="desc">Autenticação em /api/auth/login para obter o token da sessão.</p>
      <form id="login-form">
        <div class="grid">
          <div>
            <label for="login-email">E-mail</label>
            <input id="login-email" type="email" placeholder="usuario@neumann.com.br" required />
          </div>
          <div>
            <label for="login-password">Senha</label>
            <input id="login-password" type="password" placeholder="••••••••" required />
          </div>
        </div>
        <button class="btn" type="submit">Entrar</button>
      </form>
      <div class="log-box" id="login-output">Aguardando login...</div>
    </section>

    <section id="clientes" class="panel">
      <h2>Clientes</h2>
      <p class="desc">Consulta e registo de clientes da Neumann Renovadora de Veículos.</p>
      <div class="actions-row">
        <button class="btn" id="btn-load-customers">Listar /api/customers</button>
      </div>
      <div class="log-box" id="customers-output">Sem dados carregados.</div>
    </section>

    <section id="veiculos" class="panel">
      <h2>Veículos</h2>
      <p class="desc">Consulta de veículos cadastrados na base da oficina.</p>
      <div class="actions-row">
        <button class="btn" id="btn-load-vehicles">Listar /api/vehicles</button>
      </div>
      <div class="log-box" id="vehicles-output">Sem dados carregados.</div>
    </section>

    <section id="os" class="panel">
      <h2>Ordens de Serviço</h2>
      <p class="desc">Acompanhamento de orçamentos e ordens de serviço em /api/orders.</p>
      <div class="actions-row">
        <button class="btn" id="btn-load-orders">Listar /api/orders</button>
      </div>
      <div class="log-box" id="orders-output">Sem dados carregados.</div>
    </section>
  </div>

  <script>
    (function () {
      var authToken = "";
      var tabButtons = document.querySelectorAll(".tab-btn");
      var panels = document.querySelectorAll(".panel");

      tabButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var targetId = btn.getAttribute("data-tab");
          tabButtons.forEach(function (b) { b.classList.remove("active"); });
          panels.forEach(function (p) { p.classList.remove("active"); });
          btn.classList.add("active");
          var targetPanel = document.getElementById(targetId);
          if (targetPanel) {
            targetPanel.classList.add("active");
          }
        });
      });

      function authHeaders() {
        var headers = { "Content-Type": "application/json" };
        if (authToken) {
          headers["Authorization"] = "Bearer " + authToken;
        }
        return headers;
      }

      async function checkHealth() {
        var statusEl = document.getElementById("api-status");
        var outEl = document.getElementById("augusto-output");
        try {
          var res = await fetch("/health");
          var data = await res.json();
          statusEl.textContent = res.ok ? "API Online" : "API com aviso (" + res.status + ")";
          outEl.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
          statusEl.textContent = "Sem conexão com /health";
          outEl.textContent = "Erro ao consultar /health: " + (err && err.message ? err.message : String(err));
        }
      }

      document.getElementById("btn-check-health").addEventListener("click", checkHealth);

      document.getElementById("btn-augusto-resumo").addEventListener("click", function () {
        var outEl = document.getElementById("augusto-output");
        outEl.textContent =
          "Augusto ativo para Neumann Renovadora de Veículos.\\n" +
          "Áreas: Mecânica, funilaria, formulação de tintas, metalização química e diagnósticos.\\n" +
          "Token carregado: " + (authToken ? "Sim" : "Não");
      });

      document.getElementById("login-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        var outEl = document.getElementById("login-output");
        var email = document.getElementById("login-email").value.trim();
        var password = document.getElementById("login-password").value;
        try {
          var res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
          });
          var data = await res.json();
          if (res.ok && data && data.token) {
            authToken = data.token;
          }
          outEl.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
          outEl.textContent = "Falha no login: " + (err && err.message ? err.message : String(err));
        }
      });

      async function fetchEndpoint(url, targetId) {
        var outEl = document.getElementById(targetId);
        try {
          var res = await fetch(url, { headers: authHeaders() });
          var data = await res.json();
          outEl.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
          outEl.textContent = "Erro em " + url + ": " + (err && err.message ? err.message : String(err));
        }
      }

      document.getElementById("btn-load-customers").addEventListener("click", function () {
        fetchEndpoint("/api/customers", "customers-output");
      });

      document.getElementById("btn-load-vehicles").addEventListener("click", function () {
        fetchEndpoint("/api/vehicles", "vehicles-output");
      });

      document.getElementById("btn-load-orders").addEventListener("click", function () {
        fetchEndpoint("/api/orders", "orders-output");
      });

      checkHealth();
    })();
  </script>
</body>
</html>`;
