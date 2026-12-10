-- Phase 3 (items 12-13): farm financial records + agricultural weather alerts.
-- Additive only: no existing table is altered. Self-reported records, owner-scoped.

/* ------------------------------------------------------------------ */
/* 1. Farm expenses                                                    */
/* ------------------------------------------------------------------ */
create table if not exists public.farm_expenses (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid references public.farms (id) on delete set null,
  crop text,
  crop_id uuid references public.crops (id) on delete set null,
  category text not null default 'other'
    check (category in ('land_preparation', 'seeds', 'fertilizer', 'labour', 'irrigation', 'transport', 'equipment', 'other')),
  amount numeric not null default 0 check (amount >= 0),
  date date,
  description text,
  photo text,
  created_at timestamptz not null default now()
);

create index if not exists farm_expenses_farmer_idx on public.farm_expenses (farmer_id, date desc);

/* ------------------------------------------------------------------ */
/* 2. Farm income                                                      */
/* ------------------------------------------------------------------ */
create table if not exists public.farm_income (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid references public.farms (id) on delete set null,
  crop text,
  crop_id uuid references public.crops (id) on delete set null,
  category text not null default 'produce_sales'
    check (category in ('produce_sales', 'other_income')),
  amount numeric not null default 0 check (amount >= 0),
  date date,
  description text,
  buyer_note text,
  created_at timestamptz not null default now()
);

create index if not exists farm_income_farmer_idx on public.farm_income (farmer_id, date desc);

/* ------------------------------------------------------------------ */
/* 3. Harvest records                                                  */
/* ------------------------------------------------------------------ */
create table if not exists public.harvest_records (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid references public.farms (id) on delete set null,
  crop_id uuid references public.crops (id) on delete set null,
  crop text,
  qty_kg numeric not null default 0 check (qty_kg >= 0),
  harvest_date date,
  quality text default 'A' check (quality in ('A', 'B', 'C')),
  storage_location text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists harvest_records_farmer_idx on public.harvest_records (farmer_id, harvest_date desc);

/* ------------------------------------------------------------------ */
/* 4. Weather alerts logged from real Open-Meteo readings               */
/* ------------------------------------------------------------------ */
create table if not exists public.weather_alerts (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid references public.farms (id) on delete cascade,
  state text,
  alert_date date not null default current_date,
  kind text not null default 'heavy_rain',
  detail text,
  created_at timestamptz not null default now()
);

-- One alert per farm per kind per day: makes the notification path idempotent.
create unique index if not exists weather_alerts_dedup_idx
  on public.weather_alerts (farm_id, alert_date, kind);

create index if not exists weather_alerts_farmer_idx on public.weather_alerts (farmer_id, alert_date desc);

/* ------------------------------------------------------------------ */
/* 5. RLS — owner-scoped, admins read-only via is_admin()              */
/* ------------------------------------------------------------------ */
alter table public.farm_expenses enable row level security;
alter table public.farm_income enable row level security;
alter table public.harvest_records enable row level security;
alter table public.weather_alerts enable row level security;

drop policy if exists "farm_expenses_owner" on public.farm_expenses;
create policy "farm_expenses_owner" on public.farm_expenses
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

drop policy if exists "farm_income_owner" on public.farm_income;
create policy "farm_income_owner" on public.farm_income
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

drop policy if exists "harvest_records_owner" on public.harvest_records;
create policy "harvest_records_owner" on public.harvest_records
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

drop policy if exists "weather_alerts_owner" on public.weather_alerts;
create policy "weather_alerts_owner" on public.weather_alerts
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

/* ------------------------------------------------------------------ */
/* 6. Grants — same shape as the Phase 1 grant migration               */
/* ------------------------------------------------------------------ */
revoke all on public.farm_expenses from anon;
revoke all on public.farm_income from anon;
revoke all on public.harvest_records from anon;
revoke all on public.weather_alerts from anon;

grant select, insert, update, delete on public.farm_expenses to authenticated;
grant select, insert, update, delete on public.farm_income to authenticated;
grant select, insert, update, delete on public.harvest_records to authenticated;
grant select, insert, update, delete on public.weather_alerts to authenticated;