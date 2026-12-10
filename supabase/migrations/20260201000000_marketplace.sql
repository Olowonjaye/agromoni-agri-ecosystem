-- AGROMONI Phase 2 — provider dashboards (input supplier, transport, storage)
-- plus the shared transaction system: references, status history, payment
-- ledger, messaging and notifications.
-- INCREMENTAL: Phase-1 tables (profiles, farms, activities, listings, orders,
-- loan_products, loan_apps, articles, audit_events) are altered, never recreated.

create extension if not exists pgcrypto with schema extensions;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

/* ------------------------------------------------------------------ */
/* ALTER existing tables                                               */
/* ------------------------------------------------------------------ */

alter table public.profiles add column if not exists business_name text;
alter table public.profiles add column if not exists cac_number text;

-- Counterparties must be identifiable across dashboards (trade partners need
-- to know who they are dealing with). Writes stay owner/admin-only below.
drop policy if exists "profiles_select_directory" on public.profiles;
create policy "profiles_select_directory" on public.profiles
  for select to authenticated using (true);

alter table public.orders add column if not exists ref text;
alter table public.orders add column if not exists payment_status text not null default 'unpaid';
alter table public.orders add column if not exists history jsonb not null default '[]'::jsonb;

update public.orders set ref = 'AGM-PR-' || upper(substr(id::text, 1, 6)) where ref is null;
alter table public.orders alter column ref set not null;
create unique index if not exists orders_ref_key on public.orders (ref);

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('unpaid', 'paid', 'refunded'));

/* ------------------------------------------------------------------ */
/* New tables                                                          */
/* ------------------------------------------------------------------ */

create table if not exists public.input_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('fertilizers', 'seeds', 'crop_protection', 'machinery', 'irrigation', 'animal_feed', 'tools', 'other')),
  name text not null,
  description text,
  photo text,
  price numeric not null default 0,
  unit text not null default 'unit',
  stock integer not null default 0,
  delivery_states text[] not null default '{}',
  brand text,
  reg_number text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.input_orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  product_id uuid references public.input_products (id) on delete set null,
  supplier_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  product_name text not null,
  qty integer not null default 1,
  unit_price numeric not null default 0,
  total numeric not null default 0,
  delivery_location text,
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'processing', 'dispatched', 'delivered', 'completed', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  history jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  review jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.profiles (id) on delete cascade,
  type text not null default 'Truck',
  plate text not null,
  capacity_kg numeric not null default 0,
  photo text,
  created_at timestamptz not null default now()
);

create table if not exists public.transport_services (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null unique references public.profiles (id) on delete cascade,
  coverage_states text[] not null default '{}',
  rate_per_km numeric not null default 0,
  min_charge numeric not null default 0,
  available boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.transport_bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  transporter_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  cargo text not null,
  weight_kg numeric not null default 0,
  pickup text,
  dropoff text,
  pickup_date date,
  quoted_price numeric,
  status text not null default 'requested' check (status in ('requested', 'quoted', 'accepted', 'rejected', 'in_transit', 'delivered', 'completed', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  history jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  review jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.storage_facilities (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  state text,
  lga text,
  type text not null default 'warehouse' check (type in ('warehouse', 'cold_room', 'silo', 'other')),
  capacity_tonnes numeric not null default 0,
  occupied_tonnes numeric not null default 0,
  conditions text,
  supported_crops text[] not null default '{}',
  rate_per_tonne_month numeric not null default 0,
  photo text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.storage_bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  facility_id uuid not null references public.storage_facilities (id) on delete cascade,
  provider_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  crop text not null,
  tonnes numeric not null default 0,
  start_date date,
  months integer not null default 1,
  total numeric not null default 0,
  status text not null default 'requested' check (status in ('requested', 'accepted', 'rejected', 'stored', 'checked_out', 'completed', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  history jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  check_in_at timestamptz,
  check_out_at timestamptz,
  review jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists input_products_supplier_idx on public.input_products (supplier_id);
create index if not exists input_orders_supplier_idx on public.input_orders (supplier_id);
create index if not exists input_orders_customer_idx on public.input_orders (customer_id);
create index if not exists vehicles_transporter_idx on public.vehicles (transporter_id);
create index if not exists transport_bookings_transporter_idx on public.transport_bookings (transporter_id);
create index if not exists transport_bookings_customer_idx on public.transport_bookings (customer_id);
create index if not exists storage_facilities_provider_idx on public.storage_facilities (provider_id);
create index if not exists storage_bookings_provider_idx on public.storage_bookings (provider_id);
create index if not exists storage_bookings_customer_idx on public.storage_bookings (customer_id);
create index if not exists notifications_user_idx on public.notifications (user_id, read);
create index if not exists messages_thread_idx on public.messages (thread_key);

/* ------------------------------------------------------------------ */
/* RLS                                                                 */
/* ------------------------------------------------------------------ */

alter table public.input_products enable row level security;
alter table public.input_orders enable row level security;
alter table public.vehicles enable row level security;
alter table public.transport_services enable row level security;
alter table public.transport_bookings enable row level security;
alter table public.storage_facilities enable row level security;
alter table public.storage_bookings enable row level security;
alter table public.notifications enable row level security;
alter table public.messages enable row level security;

-- Catalogue, fleet, services and facilities are readable by any signed-in user.
drop policy if exists "input_products_select" on public.input_products;
create policy "input_products_select" on public.input_products
  for select to authenticated using (true);
drop policy if exists "input_products_owner_write" on public.input_products;
create policy "input_products_owner_write" on public.input_products
  for all to authenticated
  using (supplier_id = (select auth.uid()) or public.is_admin())
  with check (supplier_id = (select auth.uid()) or public.is_admin());

drop policy if exists "vehicles_select" on public.vehicles;
create policy "vehicles_select" on public.vehicles
  for select to authenticated using (true);
drop policy if exists "vehicles_owner_write" on public.vehicles;
create policy "vehicles_owner_write" on public.vehicles
  for all to authenticated
  using (transporter_id = (select auth.uid()) or public.is_admin())
  with check (transporter_id = (select auth.uid()) or public.is_admin());

drop policy if exists "transport_services_select" on public.transport_services;
create policy "transport_services_select" on public.transport_services
  for select to authenticated using (true);
drop policy if exists "transport_services_owner_write" on public.transport_services;
create policy "transport_services_owner_write" on public.transport_services
  for all to authenticated
  using (transporter_id = (select auth.uid()) or public.is_admin())
  with check (transporter_id = (select auth.uid()) or public.is_admin());

drop policy if exists "storage_facilities_select" on public.storage_facilities;
create policy "storage_facilities_select" on public.storage_facilities
  for select to authenticated using (true);
drop policy if exists "storage_facilities_owner_write" on public.storage_facilities;
create policy "storage_facilities_owner_write" on public.storage_facilities
  for all to authenticated
  using (provider_id = (select auth.uid()) or public.is_admin())
  with check (provider_id = (select auth.uid()) or public.is_admin());

-- Input orders: the buyer and the supplier both see the row; only the buyer
-- creates it and both sides may move it forward.
drop policy if exists "input_orders_select_party" on public.input_orders;
create policy "input_orders_select_party" on public.input_orders
  for select to authenticated
  using (customer_id = (select auth.uid()) or supplier_id = (select auth.uid()) or public.is_admin());
drop policy if exists "input_orders_insert_customer" on public.input_orders;
create policy "input_orders_insert_customer" on public.input_orders
  for insert to authenticated
  with check (customer_id = (select auth.uid()) or public.is_admin());
drop policy if exists "input_orders_update_party" on public.input_orders;
create policy "input_orders_update_party" on public.input_orders
  for update to authenticated
  using (customer_id = (select auth.uid()) or supplier_id = (select auth.uid()) or public.is_admin())
  with check (customer_id = (select auth.uid()) or supplier_id = (select auth.uid()) or public.is_admin());

drop policy if exists "transport_bookings_select_party" on public.transport_bookings;
create policy "transport_bookings_select_party" on public.transport_bookings
  for select to authenticated
  using (customer_id = (select auth.uid()) or transporter_id = (select auth.uid()) or public.is_admin());
drop policy if exists "transport_bookings_insert_customer" on public.transport_bookings;
create policy "transport_bookings_insert_customer" on public.transport_bookings
  for insert to authenticated
  with check (customer_id = (select auth.uid()) or public.is_admin());
drop policy if exists "transport_bookings_update_party" on public.transport_bookings;
create policy "transport_bookings_update_party" on public.transport_bookings
  for update to authenticated
  using (customer_id = (select auth.uid()) or transporter_id = (select auth.uid()) or public.is_admin())
  with check (customer_id = (select auth.uid()) or transporter_id = (select auth.uid()) or public.is_admin());

drop policy if exists "storage_bookings_select_party" on public.storage_bookings;
create policy "storage_bookings_select_party" on public.storage_bookings
  for select to authenticated
  using (customer_id = (select auth.uid()) or provider_id = (select auth.uid()) or public.is_admin());
drop policy if exists "storage_bookings_insert_customer" on public.storage_bookings;
create policy "storage_bookings_insert_customer" on public.storage_bookings
  for insert to authenticated
  with check (customer_id = (select auth.uid()) or public.is_admin());
drop policy if exists "storage_bookings_update_party" on public.storage_bookings;
create policy "storage_bookings_update_party" on public.storage_bookings
  for update to authenticated
  using (customer_id = (select auth.uid()) or provider_id = (select auth.uid()) or public.is_admin())
  with check (customer_id = (select auth.uid()) or provider_id = (select auth.uid()) or public.is_admin());

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "notifications_insert_actor" on public.notifications;
create policy "notifications_insert_actor" on public.notifications
  for insert to authenticated
  with check ((select auth.uid()) is not null);
drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "messages_select_participant" on public.messages;
create policy "messages_select_participant" on public.messages
  for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()) or public.is_admin());
drop policy if exists "messages_insert_sender" on public.messages;
create policy "messages_insert_sender" on public.messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()));

/* ------------------------------------------------------------------ */
/* Occupancy ledger                                                    */
/* ------------------------------------------------------------------ */

create or replace function public.sync_facility_occupancy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'stored' and coalesce(old.status, '') <> 'stored' then
    update public.storage_facilities
      set occupied_tonnes = coalesce(occupied_tonnes, 0) + coalesce(new.tonnes, 0)
      where id = new.facility_id;
  elsif coalesce(old.status, '') = 'stored' and new.status <> 'stored' then
    update public.storage_facilities
      set occupied_tonnes = greatest(coalesce(occupied_tonnes, 0) - coalesce(new.tonnes, 0), 0)
      where id = new.facility_id;
  end if;
  return new;
end;
$$;

drop trigger if exists storage_bookings_occupancy on public.storage_bookings;
create trigger storage_bookings_occupancy
  after update on public.storage_bookings
  for each row execute function public.sync_facility_occupancy();

/* ------------------------------------------------------------------ */
/* Signup trigger: the three new provider roles are live               */
/* ------------------------------------------------------------------ */

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := coalesce(meta->>'role', 'farmer');
  v_waitlisted boolean;
begin
  v_waitlisted := v_role in ('investor', 'government');
  insert into public.profiles (
    id, email, full_name, name, role, phone, state, lga,
    farm_size, crops, experience, organization, business_name,
    verification, waitlisted
  ) values (
    new.id,
    new.email,
    meta->>'full_name',
    coalesce(meta->>'name', split_part(coalesce(new.email, ''), '@', 1)),
    v_role,
    meta->>'phone',
    meta->>'state',
    meta->>'lga',
    nullif(meta->>'farmSize', '')::numeric,
    case
      when jsonb_typeof(meta->'crops') = 'array'
        then array(select jsonb_array_elements_text(meta->'crops'))
      else null
    end,
    nullif(meta->>'experience', '')::integer,
    meta->>'organization',
    meta->>'organization',
    case when v_waitlisted then 'unverified' else 'pending' end,
    v_waitlisted
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        role = coalesce(nullif(public.profiles.role, ''), excluded.role);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ------------------------------------------------------------------ */
/* Demo providers + catalogue seed (idempotent, failure tolerant)      */
/* ------------------------------------------------------------------ */

create or replace function public.ensure_demo_user(p_email text, p_password text, p_meta jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_id uuid;
begin
  select u.id into v_id from auth.users u where u.email = p_email limit 1;
  if v_id is not null then
    return v_id;
  end if;

  v_id := gen_random_uuid();
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    p_email, extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, p_meta, false, false
  );

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', p_email), 'email', now(), now(), now())
  on conflict do nothing;

  return v_id;
exception when others then
  raise notice 'demo user % skipped: %', p_email, sqlerrm;
  select u.id into v_id from auth.users u where u.email = p_email limit 1;
  return v_id;
end;
$$;

do $$
declare
  v_supplier uuid;
  v_transport uuid;
  v_storage uuid;
begin
  v_supplier := public.ensure_demo_user(
    'supplier@agromoni.ng',
    'demo1234',
    '{"role":"input_supplier","name":"Ifeanyi Okafor","organization":"GreenAcre Inputs Ltd","phone":"0803 118 4420","state":"Kaduna","lga":"Zaria"}'::jsonb
  );
  v_transport := public.ensure_demo_user(
    'transport@agromoni.ng',
    'demo1234',
    '{"role":"transport","name":"Musa Danjuma","organization":"Sahel Haulage & Logistics","phone":"0806 552 9014","state":"Kano","lga":"Gezawa"}'::jsonb
  );
  v_storage := public.ensure_demo_user(
    'storage@agromoni.ng',
    'demo1234',
    '{"role":"storage","name":"Ngozi Eze","organization":"Middlebelt Grain Storage","phone":"0809 774 2210","state":"Benue","lga":"Makurdi"}'::jsonb
  );

  if v_supplier is not null then
    update public.profiles set
      verification = 'verified',
      business_name = 'GreenAcre Inputs Ltd',
      cac_number = 'RC 1742093',
      organization = 'GreenAcre Inputs Ltd',
      bio = 'Certified agro-input distributor supplying NAFDAC-registered fertiliser, hybrid seed and crop protection to cooperatives across Kaduna, Kano and Plateau since 2016.',
      phone = '0803 118 4420',
      state = 'Kaduna',
      lga = 'Zaria'
    where id = v_supplier;

    if not exists (select 1 from public.input_products where supplier_id = v_supplier) then
      insert into public.input_products
        (supplier_id, category, name, description, photo, price, unit, stock, delivery_states, brand, reg_number)
      values
        (v_supplier, 'fertilizers', 'NPK 20:10:10 Blended Fertiliser',
         'Granular NPK blend for cereals and tubers. NAFDAC-registered, 50kg woven bag with moisture barrier, sold by the bag. Recommended for maize at 4 bags per hectare.',
         'https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/npk-fertilizer-sacks-9aa08f1c-1796749709433.webp',
         52000, '50kg bag', 340, array['Kaduna','Kano','Plateau','FCT'], 'GreenAcre Blends', 'NAFDAC 04-3318'),
        (v_supplier, 'seeds', 'Hybrid Maize Seed (SAMMAZ 52)',
         'Drought-tolerant hybrid maize seed with 2.4 t/ha potential under rain-fed conditions. Treated seed, 10kg bag, germination tested at 96%.',
         'https://images.pexels.com/photos/1346292/pexels-photo-1346292.jpeg?auto=compress&cs=tinysrgb&w=1600',
         18500, '10kg bag', 210, array['Kaduna','Kano','Oyo','Benue'], 'Premier Seeds', 'SON CAP 2291-B'),
        (v_supplier, 'crop_protection', 'Selective Maize Herbicide 1L',
         'Post-emergence herbicide for grass and broadleaf weeds in maize. One litre covers half a hectare. Complimentary calibrated measuring cup included.',
         'https://picsum.photos/id/808/1600/1000',
         7400, '1L bottle', 480, array['Kaduna','Kano','Plateau','FCT','Benue'], 'AgroShield', 'NAFDAC 02-8840'),
        (v_supplier, 'machinery', 'Knapsack Sprayer 16L',
         'Lever-operated 16 litre knapsack sprayer with brass nozzle set and pressure regulator. Spare seal kit supplied. Field-serviceable in under ten minutes.',
         'https://picsum.photos/id/491/1600/1000',
         26500, 'unit', 64, array['Kaduna','Kano','Plateau','Oyo','FCT'], 'FarmRite', 'SON MAN-7714'),
        (v_supplier, 'irrigation', 'Drip Irrigation Starter Kit (0.25 ha)',
         'Complete drip kit for a quarter hectare: 400m of 16mm lateral line, filter unit, connectors and a solar-ready pressure pump bracket.',
         'https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/drip-irrigation-tubing-fbdc4c26-1796749710992.webp',
         148000, 'kit', 18, array['Kaduna','Kano','Oyo','Lagos','FCT'], 'AquaField', 'SON IRI-3320'),
        (v_supplier, 'animal_feed', 'Layer Grower Feed 25kg',
         'Crude protein 17% grower mash for pullets from week 9 to point of lay. Mill-fresh, 25kg laminated sack with batch and production dates.',
         'https://dala-prod-public-storage.s3.eu-west-1.amazonaws.com/generated-images/b862bd65-71e1-4e5a-a5c1-d34b1e1306ca/poultry-feed-pellets-35d122d2-1796749715078.webp',
         15200, '25kg sack', 260, array['Kaduna','Kano','Oyo','Lagos'], 'VitalFeed', 'NAFDAC 08-1195');
    end if;
  end if;

  if v_transport is not null then
    update public.profiles set
      verification = 'verified',
      business_name = 'Sahel Haulage & Logistics',
      cac_number = 'RC 2218870',
      organization = 'Sahel Haulage & Logistics',
      bio = 'Bulk agricultural haulage out of Kano and Kaduna with covered trucks, grain-safe tarpaulins and tracked long-haul routes to the south.',
      phone = '0806 552 9014',
      state = 'Kano',
      lga = 'Gezawa'
    where id = v_transport;

    if not exists (select 1 from public.vehicles where transporter_id = v_transport) then
      insert into public.vehicles (transporter_id, type, plate, capacity_kg, photo)
      values
        (v_transport, 'Truck', 'KMC 482 XA', 18000, null),
        (v_transport, 'Van', 'KJA 771 BD', 3200, null);
    end if;

    insert into public.transport_services
      (transporter_id, coverage_states, rate_per_km, min_charge, available, notes)
    values
      (v_transport, array['Kano','Kaduna','Plateau','FCT','Benue','Oyo','Lagos'], 780, 45000, true,
       'Tarpaulin-covered trucks, loading crew included on bulk grain. Overnight movement on the Kano–Lagos corridor.')
    on conflict (transporter_id) do nothing;
  end if;

  if v_storage is not null then
    update public.profiles set
      verification = 'verified',
      business_name = 'Middlebelt Grain Storage',
      cac_number = 'RC 1904417',
      organization = 'Middlebelt Grain Storage',
      bio = 'Hermetic warehouse and cold-room capacity for grain and horticulture operators, with weighbridge, fumigation and monthly stock statements.',
      phone = '0809 774 2210',
      state = 'Benue',
      lga = 'Makurdi'
    where id = v_storage;

    if not exists (select 1 from public.storage_facilities where provider_id = v_storage) then
      insert into public.storage_facilities
        (provider_id, name, state, lga, type, capacity_tonnes, occupied_tonnes, conditions, supported_crops, rate_per_tonne_month, photo, active)
      values
        (v_storage, 'Makurdi Central Warehouse', 'Benue', 'Makurdi', 'warehouse', 1200, 0,
         'Hermetic silo bags, palletised stacking, fumigation on intake, weighbridge on site, 24-hour security.',
         array['Maize','Rice','Soybeans','Cassava'], 4800, null, true),
        (v_storage, 'Gboko Cold Room Annex', 'Benue', 'Gboko', 'cold_room', 240, 0,
         '2–8°C cold room with backup generator, humidity logging and daily temperature records shared with the owner.',
         array['Tomatoes','Yams'], 11500, null, true);
    end if;
  end if;
end $$;