-- Phase 2 §11 — cross-dashboard shared-record linkage.
-- Purely additive: no drops of existing columns, policies or data.

/* ------------------------------------------------------------------ */
/* 1. Optional link from a logistics booking to a produce order         */
/* ------------------------------------------------------------------ */
alter table public.transport_bookings
  add column if not exists order_id uuid references public.orders (id) on delete set null;

alter table public.storage_bookings
  add column if not exists order_id uuid references public.orders (id) on delete set null;

create index if not exists transport_bookings_order_id_idx
  on public.transport_bookings (order_id);

create index if not exists storage_bookings_order_id_idx
  on public.storage_bookings (order_id);

/* ------------------------------------------------------------------ */
/* 2. The farmer behind a linked order may read that booking            */
/* ------------------------------------------------------------------ */
drop policy if exists "transport booking read linked order" on public.transport_bookings;
create policy "transport booking read linked order"
  on public.transport_bookings
  for select
  to authenticated
  using (
    order_id is not null
    and exists (
      select 1 from public.orders o
      where o.id = transport_bookings.order_id
        and o.farmer_id = auth.uid()
    )
  );

drop policy if exists "storage booking read linked order" on public.storage_bookings;
create policy "storage booking read linked order"
  on public.storage_bookings
  for select
  to authenticated
  using (
    order_id is not null
    and exists (
      select 1 from public.orders o
      where o.id = storage_bookings.order_id
        and o.farmer_id = auth.uid()
    )
  );

/* ------------------------------------------------------------------ */
/* 3. Any authenticated customer (buyer included) may create a booking  */
/*    for themselves and only themselves.                              */
/* ------------------------------------------------------------------ */
drop policy if exists "transport booking customer insert" on public.transport_bookings;
create policy "transport booking customer insert"
  on public.transport_bookings
  for insert
  to authenticated
  with check (customer_id = auth.uid());

drop policy if exists "storage booking customer insert" on public.storage_bookings;
create policy "storage booking customer insert"
  on public.storage_bookings
  for insert
  to authenticated
  with check (customer_id = auth.uid());

/* ------------------------------------------------------------------ */
/* 4. Customers keep control of their own booking records              */
/* ------------------------------------------------------------------ */
drop policy if exists "transport booking customer update" on public.transport_bookings;
create policy "transport booking customer update"
  on public.transport_bookings
  for update
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

drop policy if exists "storage booking customer update" on public.storage_bookings;
create policy "storage booking customer update"
  on public.storage_bookings
  for update
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());