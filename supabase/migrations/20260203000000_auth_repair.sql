-- Auth repair: defensive signup trigger, audit-insert RLS, instant activation.
-- Idempotent — safe to run on an already-provisioned project.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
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
$function$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Audit trail: any caller (signed in or anonymous, e.g. at sign-in time) can
-- append an event; only admins can read the trail.
grant insert on public.audit_events to anon, authenticated;
grant select on public.audit_events to authenticated;

drop policy if exists audit_insert on public.audit_events;
create policy audit_insert on public.audit_events
  for insert to authenticated with check (true);

drop policy if exists audit_insert_anon on public.audit_events;
create policy audit_insert_anon on public.audit_events
  for insert to anon with check (true);

-- Profile access keeps the owner/admin model.
grant select, insert, update on public.profiles to authenticated;

drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Accounts created before this fix were never confirmed (the project has no
-- custom SMTP), which blocks password sign-in entirely. Activate them so the
-- people who already signed up can get in.
update auth.users
set email_confirmed_at = now()
where email_confirmed_at is null;