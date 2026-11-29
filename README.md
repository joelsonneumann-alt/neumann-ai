# NEUMANN AI — Backend inicial

API inicial em Node.js + TypeScript + Express + PostgreSQL.

## Rotas disponíveis

- `GET /health` — verifica API e conexão com o banco.
- `POST /api/auth/login` — autenticação por e-mail e senha.
- `GET /api/customers` — lista clientes (requer token).
- `POST /api/customers` — cadastra cliente (requer token).
- `GET /api/vehicles` — lista veículos (requer token).
- `POST /api/vehicles` — cadastra veículo (requer token).
- `GET /api/service-orders` — lista OS (requer token).
- `POST /api/service-orders` — cria OS (requer token).
- `PATCH /api/service-orders/:id/status` — altera status (admin).

## Preparação

1. Instale Node.js LTS e PostgreSQL 15 ou superior.
2. Crie um banco e usuário PostgreSQL exclusivos para a aplicação.
3. Execute o arquivo `neumann_ai_banco_inicial.sql` no banco.
4. Copie `.env.example` para `.env` e preencha as variáveis.
5. Gere um `JWT_SECRET` longo, aleatório e exclusivo. Não o compartilhe.
6. Execute `npm install`, depois `npm run dev`.

## Criar usuário inicial

Não existe senha padrão e não há usuário pré-criado. Depois de configurar o banco,
gere um hash bcrypt com uma ferramenta confiável no ambiente privado e insira o usuário
por um procedimento administrativo seguro. Não envie senhas pelo chat.

Exemplo de SQL (substitua os valores e use um hash bcrypt já gerado):

```sql
INSERT INTO app_users (full_name, email, password_hash, role)
VALUES ('Administrador principal', 'admin@seudominio.com', '$2b$12$HASH_BCRYPT_GERADO', 'owner_admin');
```

Crie o segundo administrador com outro e-mail e senha individual, usando `operational_admin`.

## Atenção antes de usar com clientes reais

Este é um esqueleto inicial, não um sistema pronto para produção. Antes da implantação:
- adicionar rate limiting e proteção contra tentativas repetidas de login;
- configurar HTTPS, gestão de segredos e política de CORS restrita;
- adicionar validação de permissões por campo e auditoria completa;
- implementar fluxo de recuperação de senha e MFA;
- revisar transações e consistência de auditoria;
- configurar backups testados, monitoramento e política de retenção;
- revisar LGPD, consentimento e controles de acesso;
- executar testes automatizados e revisão de segurança.

Nunca exponha o PostgreSQL diretamente à internet. O cliente deve acessar somente a API.
