-- AGROMONI Phase 3 — farmer services, farm management & agricultural intelligence.
-- INCREMENTAL: existing tables (farms, activities, articles) are ALTERED, never
-- recreated. New tables use `create table if not exists`. CHECK constraints on
-- activities.type and articles.category are dropped-and-recreated only to WIDEN
-- the allowed value set — every legacy literal stays valid so existing rows pass.
-- RLS mirrors the Phase 1/2 owner-scoped pattern (farmer_id = auth.uid()) with
-- admin/expert review via the existing public.is_admin() security-definer helper.

/* ------------------------------------------------------------------ */
/* 1. Farm management upgrade — widen the farms record                 */
/* ------------------------------------------------------------------ */

alter table public.farms add column if not exists community text;
alter table public.farms add column if not exists address text;
alter table public.farms add column if not exists description text;
alter table public.farms add column if not exists size_unit text not null default 'hectares';
alter table public.farms add column if not exists ownership_type text;
alter table public.farms add column if not exists soil_type text;
alter table public.farms add column if not exists soil_info text;
alter table public.farms add column if not exists water_source text;
alter table public.farms add column if not exists irrigation text;
alter table public.farms add column if not exists farming_system text;
alter table public.farms add column if not exists archived boolean not null default false;

/* ------------------------------------------------------------------ */
/* 2. Activity management + calendar — widen activities                */
/* ------------------------------------------------------------------ */

alter table public.activities add column if not exists title text;
alter table public.activities add column if not exists status text not null default 'planned';
alter table public.activities add column if not exists expense numeric;
alter table public.activities add column if not exists photos text[] not null default '{}';
alter table public.activities add column if not exists crop_id uuid;

alter table public.activities drop constraint if exists activities_type_check;
alter table public.activities add constraint activities_type_check check (
  type in (
    'planting', 'harvest', 'input', 'inspection',
    'land_preparation', 'fertilizer', 'irrigation', 'weeding',
    'pest_control', 'disease_management', 'monitoring', 'post_harvest'
  )
);

alter table public.activities drop constraint if exists activities_status_check;
alter table public.activities add constraint activities_status_check
  check (status in ('planned', 'completed'));

create index if not exists activities_status_idx on public.activities (farmer_id, status);
create index if not exists activities_date_idx on public.activities (date);

/* ------------------------------------------------------------------ */
/* 3. Knowledge Centre — widen articles                                */
/* ------------------------------------------------------------------ */

alter table public.articles add column if not exists author text;
alter table public.articles add column if not exists image_url text;
alter table public.articles add column if not exists related_crops text[] not null default '{}';
alter table public.articles add column if not exists refs text;

alter table public.articles drop constraint if exists articles_category_check;
alter table public.articles add constraint articles_category_check check (
  category in (
    -- legacy Phase 1/2 values (kept valid)
    'weather', 'news', 'advisory', 'pest', 'practice',
    -- Phase 3 knowledge categories
    'planting', 'soil_health', 'irrigation', 'crop_nutrition', 'pest_management',
    'disease_management', 'harvest', 'post_harvest', 'market_prices', 'climate',
    'livestock', 'machinery'
  )
);

/* ------------------------------------------------------------------ */
/* 4. Crop management                                                  */
/* ------------------------------------------------------------------ */

create table if not exists public.crops (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete cascade,
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  category text not null default 'other',
  area numeric not null default 0,
  planted_date date,
  expected_harvest date,
  seed_variety text,
  planting_method text,
  season text,
  expected_yield numeric,
  actual_yield numeric,
  status text not null default 'planted' check (status in ('planted', 'growing', 'harvested')),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists crops_farm_idx on public.crops (farm_id);
create index if not exists crops_farmer_idx on public.crops (farmer_id);

/* ------------------------------------------------------------------ */
/* 5. Pest & disease reporting                                         */
/* ------------------------------------------------------------------ */

create table if not exists public.pest_reports (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid references public.farms (id) on delete set null,
  crop text not null default '',
  kind text not null default 'pest' check (kind in ('pest', 'disease')),
  title text not null,
  symptoms text not null default '',
  photos text[] not null default '{}',
  observed_date date,
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'response_available', 'resolved')),
  response text,
  responded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists pest_reports_farmer_idx on public.pest_reports (farmer_id);

/* ------------------------------------------------------------------ */
/* 6. Advisory & extension requests                                    */
/* ------------------------------------------------------------------ */

create table if not exists public.advisory_requests (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles (id) on delete cascade,
  advisor_id uuid references public.profiles (id) on delete set null,
  subject text not null,
  problem text not null default '',
  photos text[] not null default '{}',
  preferred_date date,
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'response_available', 'resolved')),
  response text,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists advisory_requests_farmer_idx on public.advisory_requests (farmer_id);
create index if not exists advisory_requests_advisor_idx on public.advisory_requests (advisor_id);

/* ------------------------------------------------------------------ */
/* 7. Saved articles                                                   */
/* ------------------------------------------------------------------ */

create table if not exists public.saved_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  article_id uuid not null references public.articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, article_id)
);
create index if not exists saved_articles_user_idx on public.saved_articles (user_id);

/* ------------------------------------------------------------------ */
/* 8. Agromoni AI assistant — conversations + messages                 */
/* ------------------------------------------------------------------ */

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now()
);
create index if not exists ai_conversations_user_idx on public.ai_conversations (user_id);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  source text not null default 'offline' check (source in ('ai', 'offline')),
  created_at timestamptz not null default now()
);
create index if not exists ai_messages_conversation_idx on public.ai_messages (conversation_id);

/* ------------------------------------------------------------------ */
/* 9. RLS — owner-scoped, admin/expert review via is_admin()           */
/* ------------------------------------------------------------------ */

alter table public.crops enable row level security;
alter table public.pest_reports enable row level security;
alter table public.advisory_requests enable row level security;
alter table public.saved_articles enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

-- Crops: owner full control.
drop policy if exists "crops_owner" on public.crops;
create policy "crops_owner" on public.crops
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

-- Pest reports: farmer owns; admin/expert reviews (update + read all).
drop policy if exists "pest_reports_owner" on public.pest_reports;
create policy "pest_reports_owner" on public.pest_reports
  for all to authenticated
  using (farmer_id = (select auth.uid()) or public.is_admin())
  with check (farmer_id = (select auth.uid()));

-- Advisory requests: farmer owns; assigned advisor or admin may read/respond.
drop policy if exists "advisory_owner" on public.advisory_requests;
create policy "advisory_owner" on public.advisory_requests
  for all to authenticated
  using (
    farmer_id = (select auth.uid())
    or advisor_id = (select auth.uid())
    or public.is_admin()
  )
  with check (farmer_id = (select auth.uid()));

-- Saved articles: strictly own rows.
drop policy if exists "saved_articles_owner" on public.saved_articles;
create policy "saved_articles_owner" on public.saved_articles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- AI conversations + messages: own rows only.
drop policy if exists "ai_conversations_owner" on public.ai_conversations;
create policy "ai_conversations_owner" on public.ai_conversations
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "ai_messages_owner" on public.ai_messages;
create policy "ai_messages_owner" on public.ai_messages
  for all to authenticated
  using (
    exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id and c.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.ai_conversations c
      where c.id = ai_messages.conversation_id and c.user_id = (select auth.uid())
    )
  );

/* ------------------------------------------------------------------ */
/* 10. Grants — restore the Phase-1 privilege cascade for new tables   */
/* ------------------------------------------------------------------ */

grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.crops,
  public.pest_reports,
  public.advisory_requests,
  public.saved_articles,
  public.ai_conversations,
  public.ai_messages
to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

/* ------------------------------------------------------------------ */
/* 11. Seed — 6 Nigeria-specific knowledge articles across new cats.   */
/*     Idempotent: only inserts when the title is not already present. */
/* ------------------------------------------------------------------ */

insert into public.articles (category, title, excerpt, body, source, date, read_mins, author, related_crops, refs)
select v.category, v.title, v.excerpt, v.body, v.source, v.date::date, v.read_mins, v.author, v.related_crops, v.refs
from (values
  ('planting',
   'Maize spacing and plant population for the Nigerian guinea-savanna',
   'Right spacing balances ear size against stand count. Here is the field-tested guide for hybrid maize in the north and middle belt.',
   'For hybrid maize such as SAMMAZ 52 or SAMSAR 7, plant two seeds per station at 75 cm between rows and 25–30 cm within rows. That gives roughly 53,000–66,000 plants per hectare — the population where most Nigerian smallholders get the best ear weight without lodging. Plant at 5 cm deep into moist soil at the onset of the rains; in irrigated dry-season plots, ridge and water before sowing. Do not exceed 30 cm within-row: crowding shrinks ears and invites stalk rot in wet years. Thin to the strongest seedling 10–14 days after emergence.',
   'Agromoni Agronomy Desk — illustrative', '2026-01-12', 4, 'Agromoni Agronomy Desk', array['Maize','Sorghum'], 'IRIN maize production guidelines; NISAT variety notes.'),
  ('soil_health',
   'Reading your soil: pH, organic matter and how to correct them cheaply',
   'Most Nigerian arable soils run acidic and low in organic carbon. Simple amendments out-perform blind fertiliser top-dressing.',
   'A soil test tells you more per naira than any bag of fertiliser. Where pH sits below 5.5, apply agricultural lime at 2–2.5 tonnes per hectare and work it in a season before planting; this unlocks the phosphorus already in the soil. Where organic carbon is low — sandy soils in the far north, or continuously cropped land — add 5–10 tonnes of well-rotted manure or compost per hectare, and rotate cereals with legumes such as soybean or groundnut to fix nitrogen and build structure. Never burn crop residue on fields you want to keep fertile; mulch or incorporate it instead.',
   'Agromoni Agronomy Desk — illustrative', '2026-01-20', 5, 'Agromoni Agronomy Desk', array['Maize','Soybeans','Groundnut'], 'NRRI soil-fertility recommendations; FAO soil management manual.'),
  ('pest_management',
   'Fall armyworm: scouting thresholds and the least-toxic control ladder',
   'Fall armyworm can erase a maize field in days. Scout early, act on thresholds, and escalate from cultural to chemical only when needed.',
   'Start scouting the week after emergence, twice a week: part 20 plants at five points in the field and look for egg masses, window-pane leaf damage and frass in the whorl. Treat when about 20% of plants show fresh whorl damage in the vegetative stage. Escalate in order — first hand-pick egg masses and keep fields weed-free (armyworm hides on grasses); then apply botanical or Bt-based sprays such as neem oil or Bacillus thuringiensis directed into the whorl; only then use a registered agrochemical, rotated across modes of action to slow resistance. Spray late evening into the whorl, not across the whole canopy.',
   'Agromoni Agronomy Desk — illustrative', '2026-02-02', 6, 'Agromoni Agronomy Desk', array['Maize','Rice'], 'FAO FAMEWS fall armyworm manual; NAFDAC registered-product list.'),
  ('disease_management',
   'Cassava mosaic disease: identify it and stop it spreading',
   'Whitefly spreads cassava mosaic. Clean planting material and early rouging are the only reliable defences for smallholders.',
   'Cassava mosaic shows as yellow, distorted, inward-rolling leaves and stunted stems; severe infection can cut tuber yield by more than half. The virus is carried by the whitefly Bemisia tabaci and through infected cuttings, so the single most effective step is to plant certified, disease-free stems from a recognised source such as a NRI or IITA multiplier. Inspect the field monthly; rogue out and burn any infected plant with a 1-metre buffer of neighbours. Intercrop cassava with maize to break the whitefly flight path, and avoid planting new fields downwind of an old, infected one.',
   'Agromoni Agronomy Desk — illustrative', '2026-02-10', 5, 'Agromoni Agronomy Desk', array['Cassava'], 'IITA cassava disease guidance; NRootS clean-stem programme.'),
  ('climate',
   'Farming with a shifting rainy season: start dates and water-smart choices',
   'Onset and cessation rains are less predictable. Adjust planting windows and pick varieties that fit the new calendar.',
   'Where the rains now arrive later and end sooner, match your variety length to the dependable rainfall window rather than the old habit date. In the guinea-savanna, an early-maturing maize (about 90–100 days) planted at confirmed onset avoids terminal drought better than a long-season variety planted on the old calendar. Build water in: tied ridges, half-moons and zai pits on sandy soils capture runoff and cut evaporation. Keep a dry-season irrigated plot for high-value vegetables to spread climate risk across the year rather than betting everything on one rainfall pattern.',
   'Agromoni Agronomy Desk — illustrative', '2026-02-18', 5, 'Agromoni Agronomy Desk', array['Maize','Cowpea','Tomatoes'], 'NiMet seasonal climate outlook; ICRISAT dryland practices.'),
  ('post_harvest',
   'Cutting grain loss after harvest: drying, threshing and safe storage',
   'Up to a third of Nigerian grain can be lost between harvest and market. Three disciplined steps protect most of it.',
   'Harvest at the right moisture and dry fast: spread maize or rice on a raised tarp or drying rack, not bare ground, and turn it daily until grain moisture reaches about 13–14% — a hand-bite test or a cheap moisture meter beats guessing. Thresh clean and winnow to remove chaff and broken kernels, which attract storage pests first. Store in hermetic bags or sealed metal drums that suffocate weevils without chemicals, off the floor in a dry, ventilated shed. Label each batch by date and field so you sell the oldest first.',
   'Agromoni Agronomy Desk — illustrative', '2026-02-24', 4, 'Agromoni Agronomy Desk', array['Maize','Rice','Soybeans'], 'Purdue post-harvest loss toolkit; hermetic-storage (PICS bag) guidance.')
) as v(category, title, excerpt, body, source, date, read_mins, author, related_crops, refs)
where not exists (select 1 from public.articles a where a.title = v.title);
