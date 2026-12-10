-- Fix: "Database error saving new user" on signup.
--
-- Root cause: the live public.profiles table stores the display name in "name"
-- and has no "full_name" column, but public.handle_new_user() inserted
-- (id, email, full_name) -> undefined column -> the trigger raised on every
-- auth.users insert and the whole signup rolled back.
--
-- This migration replaces handle_new_user() with a version that:
--   1. targets the real remote columns,
--   2. consumes the metadata keys src/lib/store.ts actually sends
--      (role, name, phone, state, lga, farmSize, crops, experience, organization),
--   3. whitelists "role" against the CHECK constraint (admin is never
--      self-assignable),
--   4. casts numerics defensively so no metadata value can abort signup.
-- Idempotent: safe to re-run.

alter table public.profiles add column if not exists full_name text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text;
  v_name text;
  v_phone text;
  v_state text;
  v_lga text;
  v_organization text;
  v_farm_size numeric;
  v_experience integer;
  v_crops text[];
begin
  -- role: only the 8 self-signup roles are accepted; anything else (including
  -- 'admin') falls back to 'farmer' so the CHECK constraint cannot fail.
  v_role := lower(btrim(coalesce(meta->>'role', 'farmer')));
  if v_role not in (
    'farmer', 'buyer', 'lender', 'investor',
    'government', 'input_supplier', 'transport', 'storage'
  ) then
    v_role := 'farmer';
  end if;

  v_name := nullif(btrim(coalesce(meta->>'name', meta->>'full_name', '')), '');
  v_phone := nullif(btrim(coalesce(meta->>'phone', '')), '');
  v_state := nullif(btrim(coalesce(meta->>'state', '')), '');
  v_lga := nullif(btrim(coalesce(meta->>'lga', '')), '');
  v_organization := nullif(btrim(coalesce(meta->>'organization', '')), '');

  -- farm_size: "3.5", 3.5 or "3.5 ha" all resolve; anything unparseable -> null.
  begin
    v_farm_size := nullif(
      regexp_replace(coalesce(meta->>'farmSize', ''), '[^0-9.]', '', 'g'), ''
    )::numeric;
  exception when others then
    v_farm_size := null;
  end;

  begin
    v_experience := nullif(
      regexp_replace(coalesce(meta->>'experience', ''), '[^0-9]', '', 'g'), ''
    )::integer;
  exception when others then
    v_experience := null;
  end;

  -- crops: array metadata -> text[]; anything else -> empty array.
  begin
    if jsonb_typeof(meta->'crops') = 'array' then
      select array_agg(value) into v_crops
      from jsonb_array_elements_text(meta->'crops') as value
      where value is not null and value <> '';
    else
      v_crops := '{}'::text[];
    end if;
  exception when others then
    v_crops := '{}'::text[];
  end;

  insert into public.profiles (
    id, email, name, full_name, role, phone, state, lga,
    farm_size, crops, experience, organization
  )
  values (
    new.id,
    new.email,
    v_name,
    v_name,
    v_role,
    v_phone,
    v_state,
    v_lga,
    v_farm_size,
    coalesce(v_crops, '{}'::text[]),
    v_experience,
    v_organization
  )
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        name = coalesce(public.profiles.name, excluded.name),
        full_name = coalesce(public.profiles.full_name, excluded.full_name);

  return new;
exception
  when others then
    -- Last line of defence: an auth.users insert must never be aborted by
    -- profile provisioning. Log loudly, still create a minimal profile row,
    -- and let the signup succeed.
    raise warning 'handle_new_user failed for %: %', new.id, sqlerrm;
    begin
      insert into public.profiles (id, email, name, full_name)
      values (new.id, new.email,
              nullif(btrim(coalesce(meta->>'name', meta->>'full_name', '')), ''),
              nullif(btrim(coalesce(meta->>'name', meta->>'full_name', '')), ''))
      on conflict (id) do nothing;
    exception when others then
      null;
    end;
    return new;
end;
$fn$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();