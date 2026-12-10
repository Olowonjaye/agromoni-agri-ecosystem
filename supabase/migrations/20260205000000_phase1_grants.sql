-- 20260205000000_phase1_grants.sql
--
-- ROOT CAUSE of "Could not save listing: permission denied for table listings":
-- The Phase-1 tables (listings, farms, activities, orders, loan_products, loan_apps,
-- articles) plus the role-dashboard tables (messages, notifications, input_*,
-- vehicles, transport_*, storage_*) were provisioned out-of-band by a role whose
-- default privileges never cascaded to anon/authenticated. Verified via
-- information_schema.role_table_grants: authenticated held ONLY
-- REFERENCES/TRIGGER/TRUNCATE on them -- no SELECT/INSERT/UPDATE/DELETE.
--
-- Postgres checks TABLE PRIVILEGES before RLS policies, so every client query failed
-- with SQLSTATE 42501 before any policy was evaluated. The RLS policies themselves are
-- present and correct (e.g. listings_insert: farmer_id = auth.uid() OR is_admin()),
-- so this migration only restores privileges. RLS stays enabled and is never touched.
--
-- Idempotent: GRANT is a no-op when the privilege already exists.

grant usage on schema public to anon, authenticated;

-- Owner/party tables: RLS policies restrict rows to the owning farmer, the counterparty,
-- or an admin, so a full DML grant is safe -- it only lets the policy decide.
grant select, insert, update, delete on table
  public.listings,
  public.farms,
  public.activities,
  public.orders,
  public.loan_products,
  public.loan_apps,
  public.articles,
  public.messages,
  public.notifications,
  public.input_products,
  public.input_orders,
  public.vehicles,
  public.transport_services,
  public.transport_bookings,
  public.storage_facilities,
  public.storage_bookings
to authenticated;

-- Marketplace catalogue is customer-facing and read-heavy; authenticated SELECT is
-- already covered above. Anonymous browsing is not exposed by the app (the shell
-- requires a signed-in session), so no anon DML/read grants are added here.

-- Keep future tables from inheriting the same defect.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;