-- ============================================================
-- Pulse Gym Management — core schema (multi-tenant)
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type role as enum ('super_admin', 'admin', 'receptionist', 'trainer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type duration_type as enum ('day', 'week', 'fortnight', 'month', 'custom');
exception when duplicate_object then null; end $$;

do $$ begin
  create type sub_status as enum ('active', 'paused', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('cash', 'card', 'wallet');
exception when duplicate_object then null; end $$;

do $$ begin
  create type gender as enum ('male', 'female', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type access_status as enum ('granted', 'denied');
exception when duplicate_object then null; end $$;

-- ---------- tenants & branches ----------
create table if not exists tenants (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists branches (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  name       text not null,
  address    text,
  phone      text,
  created_at timestamptz not null default now()
);

-- ---------- staff (linked to Supabase auth users) ----------
create table if not exists staff_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  branch_id  uuid references branches(id) on delete set null,
  full_name  text not null,
  email      text not null,
  role       role not null default 'receptionist',
  avatar_url text,
  active      boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- plans ----------
create table if not exists plans (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references tenants(id) on delete cascade,
  name             text not null,
  description      text default '',
  price            numeric(10,2) not null default 0,
  duration_type    duration_type not null default 'month',
  duration_days    integer not null default 30,
  session_count    integer,
  is_quick_checkin boolean not null default false,
  active           boolean not null default true,
  color            text not null default '#6366f1',
  created_at       timestamptz not null default now()
);

-- ---------- members ----------
create table if not exists members (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id) on delete cascade,
  branch_id     uuid not null references branches(id) on delete cascade,
  full_name     text not null,
  phone         text not null,
  phone2        text,
  photo_url     text,
  rfid_card     text,
  dob           date,
  gender        gender,
  medical_notes text,
  general_notes text,
  created_at    timestamptz not null default now()
);

create index if not exists members_tenant_idx on members(tenant_id);
create index if not exists members_branch_idx on members(branch_id);
create index if not exists members_rfid_idx on members(tenant_id, rfid_card);

-- ---------- subscriptions ----------
create table if not exists subscriptions (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id) on delete cascade,
  member_id      uuid not null references members(id) on delete cascade,
  plan_id        uuid not null references plans(id) on delete restrict,
  start_date     date not null,
  end_date       date not null,
  status         sub_status not null default 'active',
  sessions_total integer,
  sessions_used  integer not null default 0,
  price_paid     numeric(10,2) not null default 0,
  discount       numeric(5,2) not null default 0,
  payment_method payment_method not null default 'cash',
  code           text not null,
  paused_at      timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists subs_member_idx on subscriptions(member_id);
create index if not exists subs_tenant_idx on subscriptions(tenant_id);
create index if not exists subs_code_idx on subscriptions(tenant_id, code);

-- ---------- check-ins / access log ----------
create table if not exists check_ins (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id) on delete cascade,
  branch_id       uuid references branches(id) on delete set null,
  member_id       uuid references members(id) on delete set null,
  subscription_id uuid references subscriptions(id) on delete set null,
  timestamp       timestamptz not null default now(),
  gate            text not null,
  status          access_status not null,
  reason          text,
  created_at      timestamptz not null default now()
);

create index if not exists checkins_tenant_time_idx on check_ins(tenant_id, timestamp desc);
create index if not exists checkins_member_idx on check_ins(member_id);

-- ---------- realtime ----------
do $$ begin
  alter publication supabase_realtime add table members;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table subscriptions;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table check_ins;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table plans;
exception when duplicate_object then null; end $$;
