-- NEUMANN AI - Estrutura inicial do banco de dados
-- PostgreSQL 15+
-- Esta migration cria a base operacional inicial.
-- Não insira senhas em texto puro. Grave somente hashes produzidos
-- por uma biblioteca de autenticação segura no backend.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Usuários e controle de acesso
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(32) NOT NULL
        CHECK (role IN ('owner_admin', 'operational_admin', 'technician', 'augusto')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Clientes
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(160) NOT NULL,
    phone VARCHAR(32),
    email VARCHAR(254),
    preferred_contact VARCHAR(16)
        CHECK (preferred_contact IN ('whatsapp', 'phone', 'email', 'none')),
    marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
    marketing_opt_in_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    CHECK (
        (marketing_opt_in = FALSE) OR
        (marketing_opt_in = TRUE AND marketing_opt_in_at IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_customers_name
    ON customers (LOWER(full_name));
CREATE INDEX IF NOT EXISTS idx_customers_phone
    ON customers (phone);

-- 3. Veículos: um cliente pode possuir vários veículos
CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    make VARCHAR(80) NOT NULL,
    model VARCHAR(100) NOT NULL,
    model_year SMALLINT CHECK (model_year BETWEEN 1900 AND 2100),
    manufacture_year SMALLINT CHECK (manufacture_year BETWEEN 1900 AND 2100),
    version VARCHAR(100),
    plate VARCHAR(10),
    color VARCHAR(50),
    vin VARCHAR(40),
    mileage_km INTEGER CHECK (mileage_km IS NULL OR mileage_km >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_vehicles_plate
    ON vehicles (UPPER(REPLACE(plate, '-', '')))
    WHERE plate IS NOT NULL AND plate <> '';
CREATE INDEX IF NOT EXISTS idx_vehicles_customer
    ON vehicles (customer_id);

-- 4. Ordens de serviço
CREATE TABLE IF NOT EXISTS service_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    os_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    status VARCHAR(32) NOT NULL DEFAULT 'received'
        CHECK (status IN (
            'received', 'technical_evaluation', 'quote_preparation',
            'awaiting_customer_approval', 'awaiting_internal_approval',
            'approved', 'in_progress', 'quality_check', 'ready_for_delivery',
            'delivered', 'cancelled'
        )),
    service_category VARCHAR(80) NOT NULL,
    customer_complaint TEXT NOT NULL,
    technical_findings TEXT,
    assigned_to UUID REFERENCES app_users(id) ON DELETE SET NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    estimated_delivery_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    mileage_in_km INTEGER CHECK (mileage_in_km IS NULL OR mileage_in_km >= 0),
    parts_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (parts_total >= 0),
    labor_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (labor_total >= 0),
    other_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (other_charges >= 0),
    discount_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
    quote_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (quote_total >= 0),
    customer_approved_at TIMESTAMPTZ,
    internal_approved_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    internal_approved_at TIMESTAMPTZ,
    notes_internal TEXT,
    created_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (quote_total = parts_total + labor_total + other_charges - discount_total)
);

CREATE INDEX IF NOT EXISTS idx_service_orders_customer
    ON service_orders (customer_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_orders_vehicle
    ON service_orders (vehicle_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_orders_status
    ON service_orders (status);
CREATE INDEX IF NOT EXISTS idx_service_orders_assignee
    ON service_orders (assigned_to);

-- 5. Itens do orçamento/OS: peças, materiais, mão de obra e outros
CREATE TABLE IF NOT EXISTS service_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_order_id UUID NOT NULL
        REFERENCES service_orders(id) ON DELETE CASCADE,
    item_type VARCHAR(16) NOT NULL
        CHECK (item_type IN ('part', 'material', 'labor', 'other')),
    description VARCHAR(240) NOT NULL,
    quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
    internal_unit_cost NUMERIC(12,2) CHECK (
        internal_unit_cost IS NULL OR internal_unit_cost >= 0
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order
    ON service_order_items (service_order_id);

-- 6. Histórico de alterações e aprovações
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(80) NOT NULL,
    entity_id UUID,
    details JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity
    ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor
    ON audit_logs (actor_user_id, created_at DESC);

-- Atualização automática de updated_at deve ser feita pelo backend
-- ou por triggers adicionadas na próxima migration.

COMMIT;

-- IMPORTANTE PARA A IMPLEMENTAÇÃO:
-- 1. Criar usuários reais somente depois de configurar autenticação segura.
-- 2. Nunca compartilhar contas entre os dois sócios.
-- 3. Restringir no backend o acesso a internal_unit_cost e notes_internal.
-- 4. Validar que vehicle_id pertence ao customer_id informado na OS.
-- 5. Implementar trilha de auditoria para alterações e aprovações.
-- 6. Configurar backups, criptografia, políticas de acesso e LGPD antes
--    de armazenar dados reais de clientes.
-- 7. Não habilitar conexões públicas irrestritas ao PostgreSQL.
