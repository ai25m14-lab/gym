-- ============================================================
-- Pulse expansion — member fields, billing, expenses,
-- employees/attendance, activity log, and gym settings.
-- ============================================================

-- ---------- enums ----------
do $$ begin
  create type expense_category as enum
    ('rent', 'salaries', 'utilities', 'equipment', 'maintenance', 'marketing', 'supplies', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invoice_kind as enum ('subscription', 'pos', 'topup', 'card_payment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type employee_role as enum ('manager', 'receptionist', 'trainer', 'cleaner', 'sales', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('present', 'absent', 'leave', 'remote');
exception when duplicate_object then null; end $$;

do $$ begin
  create type activity_type as enum (
    'subscription_created', 'subscription_renewed', 'subscription_paused', 'subscription_resumed',
    'code_redeemed', 'member_archived', 'member_restored', 'member_deactivated',
    'member_activated', 'balance_reset'
  );
exception when duplicate_object then null; end $$;

-- ---------- member expansion ----------
alter table members add column if not exists age integer;
alter table members add column if not exists weight numeric(6,2);
alter table members add column if not exists wallet_balance numeric(10,2) not null default 0;
alter table members add column if not exists active boolean not null default true;
alter table members add column if not exists archived boolean not null default false;

-- ---------- expenses ----------
create table if not exists expenses (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  branch_id  uuid references branches(id) on delete set null,
  category   expense_category not null default 'other',
  amount     numeric(10,2) not null default 0,
  note       text not null default '',
  date       date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists expenses_tenant_idx on expenses(tenant_id, date desc);

-- ---------- invoices / billing ----------
create table if not exists invoices (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id) on delete cascade,
  branch_id       uuid references branches(id) on delete set null,
  member_id       uuid references members(id) on delete set null,
  subscription_id uuid references subscriptions(id) on delete set null,
  kind            invoice_kind not null,
  items           jsonb not null default '[]'::jsonb,
  amount          numeric(10,2) not null default 0,
  discount        numeric(5,2) not null default 0,
  payment_method  payment_method not null default 'cash',
  note            text,
  created_at      timestamptz not null default now()
);
create index if not exists invoices_tenant_idx on invoices(tenant_id, created_at desc);
create index if not exists invoices_member_idx on invoices(member_id);

-- ---------- employees ----------
create table if not exists employees (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  branch_id  uuid references branches(id) on delete set null,
  full_name  text not null,
  role       employee_role not null default 'other',
  phone      text,
  email      text,
  salary     numeric(10,2) not null default 0,
  active     boolean not null default true,
  hire_date  date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists employees_tenant_idx on employees(tenant_id);

-- ---------- attendance ----------
create table if not exists attendance (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  date        date not null default current_date,
  status      attendance_status not null default 'present',
  check_in    text,
  check_out   text,
  note        text,
  unique (employee_id, date)
);
create index if not exists attendance_tenant_idx on attendance(tenant_id, date desc);

-- ---------- activity log ----------
create table if not exists activity_logs (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references tenants(id) on delete cascade,
  type             activity_type not null,
  member_id        uuid references members(id) on delete set null,
  subscription_id  uuid references subscriptions(id) on delete set null,
  message          text not null,
  compensation_days integer,
  amount           numeric(10,2),
  actor            text,
  created_at       timestamptz not null default now()
);
create index if not exists activity_tenant_idx on activity_logs(tenant_id, created_at desc);

-- ---------- settings ----------
create table if not exists gym_settings (
  tenant_id            uuid primary key references tenants(id) on delete cascade,
  gym_name             text not null default 'My Gym',
  legal_name           text,
  logo_url             text,
  currency             text not null default 'USD',
  phone                text,
  email                text,
  address              text,
  timezone             text not null default 'Asia/Baghdad',
  expiry_warning_days  integer not null default 5,
  churn_threshold_days integer not null default 10,
  gates                jsonb not null default '["Main Turnstile","Side Gate"]'::jsonb,
  notifications_enabled boolean not null default false
);

-- ---------- RLS ----------
alter table expenses      enable row level security;
alter table invoices      enable row level security;
alter table employees     enable row level security;
alter table attendance    enable row level security;
alter table activity_logs enable row level security;
alter table gym_settings  enable row level security;

drop policy if exists expenses_rw on expenses;
create policy expenses_rw on expenses for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

drop policy if exists invoices_rw on invoices;
create policy invoices_rw on invoices for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

drop policy if exists employees_rw on employees;
create policy employees_rw on employees for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

drop policy if exists attendance_rw on attendance;
create policy attendance_rw on attendance for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

drop policy if exists activity_rw on activity_logs;
create policy activity_rw on activity_logs for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

drop policy if exists settings_rw on gym_settings;
create policy settings_rw on gym_settings for all to authenticated
  using (tenant_id = auth_tenant_id()) with check (tenant_id = auth_tenant_id());

-- ---------- realtime ----------
do $$ begin alter publication supabase_realtime add table expenses; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table invoices; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table employees; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table attendance; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table activity_logs; exception when duplicate_object then null; end $$;
