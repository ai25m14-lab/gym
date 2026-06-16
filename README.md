# Pulse — Cloud Gym Management (SaaS)

A premium, multi-tenant gym-management platform. This repository contains the
**foundation MVP**: authentication + RBAC, a member directory, a plan &
subscription factory, a real-time check-in / access-control console, and a
data-driven analytics dashboard — all behind a sleek light/dark UI.

It runs **instantly with zero setup** thanks to a seeded in-memory backend, and
flips to a real **Supabase** (PostgreSQL + Auth + Realtime + RLS) backend with a
single environment flag.

---

## ✨ What's included

| Area | Highlights |
| --- | --- |
| **Dashboard** | Net cash flow, active/paused/expired subs, check-ins today, churn risk, revenue trend chart, membership mix donut, live access feed, churn watch. Date range: day / week / month / year. |
| **Members** | Grouped directory — All / Active / Paused / Expired / **Archive** — search by name/phone/card, **Quick Register** and **full onboarding** (dual phones, RFID, **age**, **weight**, gender, DOB, inline subscription, notes). Profile **quick actions**: deactivate account, reset/clear balance, archive. |
| **Plans** | Plan factory with custom durations (Day / Week / 15-Day / Month / Custom), session caps, accent colors, and a **Quick check-in default** toggle. |
| **Subscriptions** | Assign / renew, **pause & resume with automatic compensation days**, secure transfer/extension **codes** with one-click redeem. Every action is written to the audit log. |
| **Tickets & Billing** | **Invoices** (subscriptions, POS sales, top-ups, card payments) with a POS sale builder; **Card top-up / recharge**; **Card payments** drawn from wallet balance; **Ticket reports** (revenue by type & method). |
| **Expenses** | Categorised spend tracking with monthly totals and a category breakdown. |
| **Employees** | Staff directory (roles, salaries, branch), payroll total, and **daily attendance** marking. |
| **Reports** | Current/active member counts, **subscription-type distribution**, **compensation-days report**, and a **subscription modifications log**. |
| **Settings** | Gym profile, currency/timezone, expiry & churn thresholds, access-gate editor, branches, notification toggle (roadmap). |
| **Check-in & access** | RFID scanner + manual lookup, instant grant/deny verdicts (also blocks deactivated/archived members), **unauthorized-access flagging**, real-time access log. |
| **Security** | JWT auth, role-based access control (Super Admin / Admin / Receptionist / Trainer), tenant isolation enforced by Postgres RLS. |
| **Multi-branch** | Branch switcher with isolated rosters, finances, and per-branch analytics. |
| **Theming** | Light/dark with soft gradients, glassmorphism, and micro-interactions; bilingual (EN + Arabic) navigation labels. |

---

## 🚀 Quick start (demo mode — no backend needed)

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). The app boots with a
seeded gym (`Iron Pulse Fitness`, ~40 members) stored in your browser.

**Demo logins** (password `demo1234`):

| Role | Email |
| --- | --- |
| Admin | `admin@ironpulse.gym` |
| Receptionist | `reception@ironpulse.gym` |
| Trainer | `trainer@ironpulse.gym` |
| Super Admin | `owner@ironpulse.gym` |

> Use the quick-fill buttons on the login screen. To reset the demo data, clear
> the site's local storage (or run `localStorage.clear()` in the console).

---

## 🔌 Switching to the real Supabase backend

1. Create a project at [supabase.com](https://supabase.com) (or run locally with
   the [Supabase CLI](https://supabase.com/docs/guides/cli): `supabase start`).
2. Apply the schema:
   ```bash
   # local
   supabase db reset
   # or hosted: paste supabase/migrations/*.sql then supabase/seed.sql into the SQL editor
   ```
3. Create your first auth user (Dashboard ▸ Authentication ▸ Add user), copy its
   UUID, then in the SQL editor run:
   ```sql
   select pulse_seed_demo('<that-user-uuid>', 'admin@ironpulse.gym');
   ```
4. Configure the app:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_USE_MOCK=false
   VITE_SUPABASE_URL=https://YOUR-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
5. `npm run dev` — you're now on real Postgres with realtime + RLS.

The UI talks only to the `GymApi` interface, so **nothing in the components
changes** between the two backends.

---

## 🧱 Architecture

```
src/
  app/         App shell — sidebar, topbar, nav, layout
  auth/        AuthProvider, RBAC matrix, route guards
  components/  Reusable UI (buttons, cards, modals, toasts, charts, …)
  data/        DataProvider (shared dataset + realtime), branch scoping
  domain/      Types, business helpers, analytics (churn, revenue)
  lib/api/     GymApi interface + mock & Supabase implementations + factory
  pages/       Login, Dashboard, Members, MemberProfile, Plans, CheckIn,
               Expenses, Employees, Reports, Settings, billing/*
  theme/       Light/dark theme provider
supabase/
  migrations/  0001 schema, 0002 RLS, 0003 expansion (billing/expenses/HR/audit/settings)
  seed.sql     pulse_seed_demo() helper
```

### The swappable data layer

`src/lib/api/index.ts` picks an implementation from `VITE_USE_MOCK`:

- `MockApi` — in-memory, seeded, persisted to `localStorage`, with a simple
  change-emitter that drives live UI updates.
- `SupabaseApi` — real queries, Supabase Auth, and Postgres realtime channels.

Both satisfy the same `GymApi` contract (`src/lib/api/types.ts`).

### RBAC

| Capability | Super Admin | Admin | Receptionist | Trainer |
| --- | :-: | :-: | :-: | :-: |
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Members | ✅ | ✅ | ✅ | view |
| Plans & pricing | ✅ | ✅ | — | — |
| Subscriptions | ✅ | ✅ | ✅ | — |
| Check-in | ✅ | ✅ | ✅ | ✅ |
| Tickets & billing | ✅ | ✅ | ✅ | — |
| Expenses | ✅ | ✅ | — | — |
| Employees | ✅ | ✅ | — | — |
| Reports | ✅ | ✅ | — | — |
| Finance widgets | ✅ | ✅ | — | — |
| Settings | ✅ | ✅ | — | — |

Defined in `src/auth/rbac.ts` (UI) and mirrored by Postgres RLS (`auth_role()`).

---

## 🛠️ Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Type-check only |

---

## 🗺️ Roadmap (next modules)

These are scoped but not yet built — the schema and architecture leave room for
them:

- WhatsApp / Telegram notification bridge (receipts, expiry warnings) — toggle already in Settings
- Trainer workout builder, client PRs, InBody logs
- Class scheduler with capacity capping
- PDF / Excel report export
- Hardware turnstile sync middleware
- Background task monitor & DB backups
- Employee logins (link `employees` HR records to `staff_users` auth accounts)

---

## 🧰 Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · React Router · lucide-react ·
date-fns · Supabase (PostgreSQL, Auth, Realtime, RLS).
