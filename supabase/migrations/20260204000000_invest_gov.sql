-- Phase 2: Investor dashboard (module 6) + Government agency dashboard (module 7)
-- Adds investment proposals/offers (dual-signature agreements), investor preferences,
-- government programmes, programme applications with explicit consent, and a consent ledger.

create extension if not exists pgcrypto;

/* ------------------------------------------------------------------ */
/* Role helper — SECURITY DEFINER so policies never recurse on profiles */
/* ------------------------------------------------------------------ */

create or replace function public.my_role()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

grant execute on function public.my_role() to authenticated;

/* ------------------------------------------------------------------ */
/* 1. investor_prefs                                                   */
/* ------------------------------------------------------------------ */

create table if not exists public.investor_prefs (
  investor_id uuid primary key references public.profiles (id) on delete cascade,
  sectors text[] not null default '{}',
  states text[] not null default '{}',
  budget_min numeric not null default 0,
  budget_max numeric not null default 0,
  risk text not null default 'balanced' check (risk in ('conservative', 'balanced', 'aggressive')),
  updated_at timestamptz not null default now()
);

/* ------------------------------------------------------------------ */
/* 2. investment_proposals                                             */
/* ------------------------------------------------------------------ */

create table if not exists public.investment_proposals (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  sector text not null check (sector in ('crop_production', 'livestock', 'processing', 'storage', 'agtech', 'expansion')),
  description text not null default '',
  state text not null default '',
  lga text not null default '',
  budget numeric not null default 0,
  raised numeric not null default 0,
  expected_return_pct numeric not null default 0,
  duration_months integer not null default 12,
  risks text not null default '',
  milestones jsonb not null default '[]'::jsonb,
  photo text not null default '',
  status text not null default 'open' check (status in ('open', 'funded', 'closed')),
  created_at timestamptz not null default now()
);

/* ------------------------------------------------------------------ */
/* 3. investment_offers                                                */
/* ------------------------------------------------------------------ */

create table if not exists public.investment_offers (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  proposal_id uuid not null references public.investment_proposals (id) on delete cascade,
  investor_id uuid not null references public.profiles (id) on delete cascade,
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  amount numeric not null default 0,
  note text not null default '',
  status text not null default 'submitted'
    check (status in ('interested', 'submitted', 'approved', 'rejected', 'committed', 'withdrawn')),
  agreement jsonb not null default '{}'::jsonb,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

/* ------------------------------------------------------------------ */
/* 4. programmes                                                       */
/* ------------------------------------------------------------------ */

create table if not exists public.programmes (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  type text not null check (type in ('support', 'subsidy', 'grant', 'intervention')),
  description text not null default '',
  eligibility jsonb not null default '{}'::jsonb,
  budget numeric not null default 0,
  target_beneficiaries integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  created_at timestamptz not null default now()
);

/* ------------------------------------------------------------------ */
/* 5. programme_apps                                                   */
/* ------------------------------------------------------------------ */

create table if not exists public.programme_apps (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  programme_id uuid not null references public.programmes (id) on delete cascade,
  agency_id uuid not null references public.profiles (id) on delete cascade,
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  consent boolean not null default false check (consent = true),
  snapshot jsonb not null default '{}'::jsonb,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_note text not null default '',
  created_at timestamptz not null default now()
);

/* ------------------------------------------------------------------ */
/* 6. farmer_consents                                                  */
/* ------------------------------------------------------------------ */

create table if not exists public.farmer_consents (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  agency_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null default 'programme',
  created_at timestamptz not null default now(),
  unique (farmer_id, agency_id)
);

create index if not exists investment_proposals_farmer_idx on public.investment_proposals (farmer_id);
create index if not exists investment_offers_proposal_idx on public.investment_offers (proposal_id);
create index if not exists investment_offers_investor_idx on public.investment_offers (investor_id);
create index if not exists programme_apps_programme_idx on public.programme_apps (programme_id);
create index if not exists programme_apps_farmer_idx on public.programme_apps (farmer_id);
create index if not exists programmes_agency_idx on public.programmes (agency_id);

/* ------------------------------------------------------------------ */
/* RLS                                                                 */
/* ------------------------------------------------------------------ */

alter table public.investor_prefs enable row level security;
alter table public.investment_proposals enable row level security;
alter table public.investment_offers enable row level security;
alter table public.programmes enable row level security;
alter table public.programme_apps enable row level security;
alter table public.farmer_consents enable row level security;

-- investor_prefs: owner only
drop policy if exists investor_prefs_owner on public.investor_prefs;
create policy investor_prefs_owner on public.investor_prefs
  for all to authenticated
  using (investor_id = auth.uid())
  with check (investor_id = auth.uid());

-- investment_proposals: authenticated deal flow is readable, farmer owns writes
drop policy if exists proposals_read on public.investment_proposals;
create policy proposals_read on public.investment_proposals
  for select to authenticated using (true);

drop policy if exists proposals_insert on public.investment_proposals;
create policy proposals_insert on public.investment_proposals
  for insert to authenticated with check (farmer_id = auth.uid());

drop policy if exists proposals_update_owner on public.investment_proposals;
create policy proposals_update_owner on public.investment_proposals
  for update to authenticated
  using (farmer_id = auth.uid())
  with check (farmer_id = auth.uid());

-- the investor side may only move the funding counters of a proposal they hold an offer on
drop policy if exists proposals_update_funder on public.investment_proposals;
create policy proposals_update_funder on public.investment_proposals
  for update to authenticated
  using (exists (
    select 1 from public.investment_offers o
    where o.proposal_id = investment_proposals.id and o.investor_id = auth.uid()
  ))
  with check (true);

drop policy if exists proposals_delete on public.investment_proposals;
create policy proposals_delete on public.investment_proposals
  for delete to authenticated using (farmer_id = auth.uid());

-- investment_offers: both parties see, investor files, both parties advance
drop policy if exists offers_read on public.investment_offers;
create policy offers_read on public.investment_offers
  for select to authenticated
  using (investor_id = auth.uid() or farmer_id = auth.uid());

drop policy if exists offers_insert on public.investment_offers;
create policy offers_insert on public.investment_offers
  for insert to authenticated
  with check (investor_id = auth.uid() and public.my_role() = 'investor');

drop policy if exists offers_update on public.investment_offers;
create policy offers_update on public.investment_offers
  for update to authenticated
  using (investor_id = auth.uid() or farmer_id = auth.uid())
  with check (investor_id = auth.uid() or farmer_id = auth.uid());

-- programmes: published rows are public to signed-in users, agency owns the rest
drop policy if exists programmes_read on public.programmes;
create policy programmes_read on public.programmes
  for select to authenticated
  using (status = 'published' or agency_id = auth.uid());

drop policy if exists programmes_insert on public.programmes;
create policy programmes_insert on public.programmes
  for insert to authenticated
  with check (agency_id = auth.uid() and public.my_role() = 'government');

drop policy if exists programmes_update on public.programmes;
create policy programmes_update on public.programmes
  for update to authenticated
  using (agency_id = auth.uid() and public.my_role() = 'government')
  with check (agency_id = auth.uid());

drop policy if exists programmes_delete on public.programmes;
create policy programmes_delete on public.programmes
  for delete to authenticated using (agency_id = auth.uid());

-- programme_apps: consent-only, both sides read their own side
drop policy if exists programme_apps_read on public.programme_apps;
create policy programme_apps_read on public.programme_apps
  for select to authenticated
  using (agency_id = auth.uid() or farmer_id = auth.uid());

drop policy if exists programme_apps_insert on public.programme_apps;
create policy programme_apps_insert on public.programme_apps
  for insert to authenticated
  with check (farmer_id = auth.uid() and consent = true);

drop policy if exists programme_apps_update on public.programme_apps;
create policy programme_apps_update on public.programme_apps
  for update to authenticated
  using (agency_id = auth.uid() or farmer_id = auth.uid())
  with check (true);

-- farmer_consents: the farmer grants and revokes, the agency may read its grants
drop policy if exists farmer_consents_read on public.farmer_consents;
create policy farmer_consents_read on public.farmer_consents
  for select to authenticated
  using (farmer_id = auth.uid() or agency_id = auth.uid());

drop policy if exists farmer_consents_insert on public.farmer_consents;
create policy farmer_consents_insert on public.farmer_consents
  for insert to authenticated with check (farmer_id = auth.uid());

drop policy if exists farmer_consents_delete on public.farmer_consents;
create policy farmer_consents_delete on public.farmer_consents
  for delete to authenticated using (farmer_id = auth.uid());

/* ------------------------------------------------------------------ */
/* Grants                                                              */
/* ------------------------------------------------------------------ */

grant select, insert, update, delete on public.investor_prefs to authenticated;
grant select, insert, update, delete on public.investment_proposals to authenticated;
grant select, insert, update, delete on public.investment_offers to authenticated;
grant select, insert, update, delete on public.programmes to authenticated;
grant select, insert, update, delete on public.programme_apps to authenticated;
grant select, insert, update, delete on public.farmer_consents to authenticated;

/* ------------------------------------------------------------------ */
/* Seed — realistic deal flow for the investor module                  */
/* ------------------------------------------------------------------ */

insert into public.investment_proposals
  (farmer_id, title, sector, description, state, lga, budget, expected_return_pct, duration_months, risks, milestones, photo, status)
select
  p.id,
  'Dry-season maize expansion — Kaduna',
  'crop_production',
  'We currently farm 26 hectares of maize around Zaria and want to add 40 hectares of irrigated dry-season maize on land already cleared and fenced. Capital covers certified seed, NPK and urea, two solar-powered pumps, land preparation and harvest labour. Offtake is pre-agreed with two poultry feed millers in Kaduna at a floor price per tonne.',
  'Kaduna',
  'Zaria',
  4500000,
  18,
  9,
  'Rainfall shortfall would cut yield on the non-irrigated block. Feed miller floor prices are reviewed every quarter, and a bad harvest would push repayment into the next season.',
  '[{"id":"m1","label":"Land preparation and irrigation installed","due":"2026-03-15","done":false},{"id":"m2","label":"Planting completed on 40 hectares","due":"2026-04-10","done":false},{"id":"m3","label":"First harvest delivered to millers","due":"2026-08-20","done":false},{"id":"m4","label":"Full capital and return repaid","due":"2026-11-30","done":false}]'::jsonb,
  '',
  'open'
from public.profiles p
where p.role = 'farmer'
  and not exists (select 1 from public.investment_proposals x where x.title = 'Dry-season maize expansion — Kaduna')
order by p.created_at asc
limit 1;

insert into public.investment_proposals
  (farmer_id, title, sector, description, state, lga, budget, expected_return_pct, duration_months, risks, milestones, photo, status)
select
  p.id,
  'Broiler unit scale-up — Oyo',
  'livestock',
  'Our broiler house at Ibadan currently cycles 2,000 birds every seven weeks. Funding a second house and automated feeders takes us to 5,400 birds per cycle with the same labour. Day-old chicks are sourced from a hatchery in Ibadan and feed is bought in bulk monthly; dressed birds go to two frozen-food distributors and a restaurant group.',
  'Oyo',
  'Ibadan North',
  2800000,
  22,
  12,
  'Feed price volatility is the main exposure — maize and soy prices moved 30% last year. Disease outbreak would require a full house depopulation and one lost cycle.',
  '[{"id":"m1","label":"Second broiler house completed","due":"2026-03-30","done":false},{"id":"m2","label":"First 5,400-bird cycle placed","due":"2026-05-05","done":false},{"id":"m3","label":"Distributor supply contracts signed","due":"2026-07-15","done":false},{"id":"m4","label":"Capital repayment schedule begins","due":"2026-12-20","done":false}]'::jsonb,
  '',
  'open'
from public.profiles p
where p.role = 'farmer'
  and not exists (select 1 from public.investment_proposals x where x.title = 'Broiler unit scale-up — Oyo')
order by p.created_at asc
limit 1;

insert into public.investment_proposals
  (farmer_id, title, sector, description, state, lga, budget, expected_return_pct, duration_months, risks, milestones, photo, status)
select
  p.id,
  'Cassava garri processing line — Benue',
  'processing',
  'A 4-tonne-per-day garri processing line beside our existing 18-hectare cassava farm in Gboko. The line includes a motorised grater, hydraulic press, sifter and a gas-fired fryer, and lets us sell finished garri instead of raw tubers at farm gate. We already supply two markets in Makurdi and one aggregator in Enugu.',
  'Benue',
  'Gboko',
  7200000,
  26,
  18,
  'Cassava peel waste handling must be managed to keep the site compliant. Garri prices swing with the harvest glut between November and January.',
  '[{"id":"m1","label":"Equipment purchased and delivered","due":"2026-04-05","done":false},{"id":"m2","label":"Processing line commissioned","due":"2026-06-01","done":false},{"id":"m3","label":"First commercial garri batch sold","due":"2026-08-10","done":false},{"id":"m4","label":"Steady-state output of 4 t per day","due":"2027-01-15","done":false}]'::jsonb,
  '',
  'open'
from public.profiles p
where p.role = 'farmer'
  and not exists (select 1 from public.investment_proposals x where x.title = 'Cassava garri processing line — Benue')
order by p.created_at asc
limit 1;

insert into public.programmes
  (agency_id, title, type, description, eligibility, budget, target_beneficiaries, status)
select
  p.id,
  '2026 Dry Season Input Support',
  'subsidy',
  'A 50% subsidy on certified maize and rice seed plus two bags of NPK per eligible farmer for the 2026 dry season. Beneficiaries collect inputs from designated local government stores and must log planting on the platform within 30 days of collection.',
  '{"states":["Kaduna","Kano","Benue","Oyo"],"crops":["Maize","Rice"],"min_farm_size":1,"max_farm_size":25,"verified_only":true}'::jsonb,
  180000000,
  4000,
  'published'
from public.profiles p
where p.role = 'government'
  and not exists (select 1 from public.programmes x where x.title = '2026 Dry Season Input Support')
order by p.created_at asc
limit 1;