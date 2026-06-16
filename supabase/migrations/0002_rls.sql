-- ============================================================
-- Row Level Security — tenant isolation
-- Every row is scoped to the signed-in user's tenant. The helper
-- runs as SECURITY DEFINER so it can read staff_users without
-- recursing through that table's own policies.
-- ============================================================

create or replace function auth_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from staff_users where id = auth.uid()
$$;

create or replace function auth_role()
returns role
language sql
stable
security definer
set search_path = public
as $$
  select role from staff_users where id = auth.uid()
$$;

-- Enable RLS everywhere.
alter table tenants       enable row level security;
alter table branches      enable row level security;
alter table staff_users   enable row level security;
alter table plans         enable row level security;
alter table members       enable row level security;
alter table subscriptions enable row level security;
alter table check_ins     enable row level security;

-- ---------- tenants ----------
drop policy if exists tenants_read on tenants;
create policy tenants_read on tenants
  for select to authenticated
  using (id = auth_tenant_id());

-- ---------- branches ----------
drop policy if exists branches_rw on branches;
create policy branches_rw on branches
  for all to authenticated
  using (tenant_id = auth_tenant_id())
  with check (tenant_id = auth_tenant_id());

-- ---------- staff_users ----------
drop policy if exists staff_read on staff_users;
create policy staff_read on staff_users
  for select to authenticated
  using (tenant_id = auth_tenant_id());

-- Only admins/super-admins may manage staff.
drop policy if exists staff_write on staff_users;
create policy staff_write on staff_users
  for all to authenticated
  using (tenant_id = auth_tenant_id() and auth_role() in ('admin', 'super_admin'))
  with check (tenant_id = auth_tenant_id() and auth_role() in ('admin', 'super_admin'));

-- ---------- generic tenant-scoped tables ----------
drop policy if exists plans_rw on plans;
create policy plans_rw on plans
  for all to authenticated
  using (tenant_id = auth_tenant_id())
  with check (tenant_id = auth_tenant_id());

drop policy if exists members_rw on members;
create policy members_rw on members
  for all to authenticated
  using (tenant_id = auth_tenant_id())
  with check (tenant_id = auth_tenant_id());

drop policy if exists subscriptions_rw on subscriptions;
create policy subscriptions_rw on subscriptions
  for all to authenticated
  using (tenant_id = auth_tenant_id())
  with check (tenant_id = auth_tenant_id());

drop policy if exists checkins_rw on check_ins;
create policy checkins_rw on check_ins
  for all to authenticated
  using (tenant_id = auth_tenant_id())
  with check (tenant_id = auth_tenant_id());
