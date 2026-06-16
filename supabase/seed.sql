-- ============================================================
-- Demo seed helper.
--
-- Auth users can't be created from plain SQL on hosted Supabase, so seeding
-- is exposed as a function you call AFTER creating your first auth user.
--
-- Steps:
--   1. Create an auth user (Dashboard ▸ Authentication ▸ Add user, or sign up
--      through the app once VITE_USE_MOCK=false).
--   2. Copy that user's UUID.
--   3. Run:  select pulse_seed_demo('<that-uuid>', 'you@gym.com');
--
-- It provisions a tenant, two branches, a plan catalogue, the calling user as
-- Admin, and a handful of members + subscriptions so the dashboard isn't empty.
-- Safe to run once; re-running with an existing slug is a no-op.
-- ============================================================

create or replace function pulse_seed_demo(admin_uid uuid, admin_email text default 'admin@ironpulse.gym')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t_id uuid;
  b_down uuid;
  b_marina uuid;
  p_day uuid;
  p_month uuid;
  m_id uuid;
begin
  if exists (select 1 from tenants where slug = 'iron-pulse') then
    return 'Already seeded.';
  end if;

  insert into tenants (name, slug) values ('Iron Pulse Fitness', 'iron-pulse') returning id into t_id;

  insert into branches (tenant_id, name, address, phone)
    values (t_id, 'Downtown Flagship', '14 Rasheed St', '+964 770 111 2233') returning id into b_down;
  insert into branches (tenant_id, name, address, phone)
    values (t_id, 'Marina Club', '8 Corniche Rd', '+964 771 444 5566') returning id into b_marina;

  insert into staff_users (id, tenant_id, branch_id, full_name, email, role)
    values (admin_uid, t_id, b_down, 'Demo Admin', admin_email, 'admin');

  insert into plans (tenant_id, name, price, duration_type, duration_days, session_count, is_quick_checkin, color)
    values (t_id, 'Day Pass', 8, 'day', 1, 1, true, '#38bdf8') returning id into p_day;
  insert into plans (tenant_id, name, price, duration_type, duration_days, color)
    values (t_id, 'Weekly', 25, 'week', 7, '#34d399');
  insert into plans (tenant_id, name, price, duration_type, duration_days, color)
    values (t_id, '15-Day Flex', 40, 'fortnight', 15, '#a855f7');
  insert into plans (tenant_id, name, price, duration_type, duration_days, color)
    values (t_id, 'Monthly Pro', 65, 'month', 30, '#6366f1') returning id into p_month;
  insert into plans (tenant_id, name, price, duration_type, duration_days, color)
    values (t_id, 'Quarterly Elite', 170, 'custom', 90, '#f59e0b');
  insert into plans (tenant_id, name, price, duration_type, duration_days, session_count, color)
    values (t_id, 'PT · 12 Sessions', 220, 'custom', 60, 12, '#f43f5e');

  -- A few members with active subscriptions.
  for i in 1..6 loop
    insert into members (tenant_id, branch_id, full_name, phone, rfid_card)
      values (
        t_id,
        case when i % 2 = 0 then b_marina else b_down end,
        'Demo Member ' || i,
        '+964 770 000 00' || lpad(i::text, 2, '0'),
        'RF20000' || i
      )
      returning id into m_id;

    insert into subscriptions
      (tenant_id, member_id, plan_id, start_date, end_date, status, price_paid, payment_method, code)
      values (
        t_id, m_id, p_month,
        current_date - (i * 2),
        current_date + (30 - i * 2),
        'active', 65, 'cash',
        'PX-DEMO-' || lpad(i::text, 4, '0')
      );
  end loop;

  return 'Seeded tenant Iron Pulse Fitness with 6 members.';
end;
$$;
