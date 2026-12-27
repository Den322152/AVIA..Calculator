-- AVIA CALCULATOR v4.6 — secure 4-digit PIN authentication
-- Run once in Supabase SQL Editor. Does not delete or reset pilot records.
-- Private tables are accessible only through service-role Edge Function RPCs.

begin;

create table if not exists private.pilot_pin_credentials (
  pilot_id uuid primary key references private.pilots(id) on delete cascade,
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  pin_salt text not null,
  pin_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.pilot_pin_rate_limits (
  phone_e164 text primary key,
  failed_attempts integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table private.pilot_pin_rate_limits add column if not exists window_started_at timestamptz not null default now();

alter table private.pilot_pin_credentials enable row level security;
alter table private.pilot_pin_rate_limits enable row level security;
revoke all on table private.pilot_pin_credentials from public, anon, authenticated;
revoke all on table private.pilot_pin_rate_limits from public, anon, authenticated;

-- First PIN setup is allowed only from the already-linked legacy device/session.
create or replace function public.pilot_pin_enrollment_context(
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_auth_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_pilot_id uuid;
  v_profile_id uuid;
  v_profile_auth_user_id uuid;
  v_display_name text;
  v_matches integer;
begin
  select pg_catalog.count(*)
    into v_matches
    from private.pilots p
   where pg_catalog.lower(pg_catalog.btrim(p.first_name)) = pg_catalog.lower(pg_catalog.btrim(coalesce(p_first_name, '')))
     and pg_catalog.lower(pg_catalog.btrim(p.last_name)) = pg_catalog.lower(pg_catalog.btrim(coalesce(p_last_name, '')))
     and pg_catalog.regexp_replace(p.phone_e164, '[^0-9]', '', 'g') = pg_catalog.regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
     and p.is_active = true;

  if v_matches <> 1 then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'pilot_not_found');
  end if;

  select p.id, pp.id, pp.auth_user_id, pp.display_name
    into v_pilot_id, v_profile_id, v_profile_auth_user_id, v_display_name
    from private.pilots p
    join private.pilot_profiles pp on pp.pilot_id = p.id
   where pg_catalog.lower(pg_catalog.btrim(p.first_name)) = pg_catalog.lower(pg_catalog.btrim(coalesce(p_first_name, '')))
     and pg_catalog.lower(pg_catalog.btrim(p.last_name)) = pg_catalog.lower(pg_catalog.btrim(coalesce(p_last_name, '')))
     and pg_catalog.regexp_replace(p.phone_e164, '[^0-9]', '', 'g') = pg_catalog.regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
     and p.is_active = true
   limit 1;

  if v_profile_id is null or v_profile_auth_user_id is distinct from p_auth_user_id then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'legacy_binding_mismatch');
  end if;

  if exists (
    select 1 from private.pilot_pin_credentials c where c.pilot_id = v_pilot_id
  ) then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'pin_already_set');
  end if;

  return pg_catalog.jsonb_build_object(
    'success', true,
    'pilot_id', v_pilot_id,
    'profile_id', v_profile_id,
    'display_name', v_display_name
  );
end;
$function$;

-- Atomically move the existing pilot profile from the old anonymous Auth user
-- to the new permanent Auth user and save only a salted server-side PIN hash.
create or replace function public.pilot_pin_enroll_commit(
  p_pilot_id uuid,
  p_old_auth_user_id uuid,
  p_new_auth_user_id uuid,
  p_pin_salt text,
  p_pin_hash text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_rows integer;
begin
  if p_pin_salt is null or pg_catalog.length(p_pin_salt) <> 32
     or p_pin_hash is null or pg_catalog.length(p_pin_hash) <> 64 then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'invalid_pin_hash');
  end if;

  if exists (select 1 from private.pilot_pin_credentials c where c.pilot_id = p_pilot_id) then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'pin_already_set');
  end if;

  update private.pilot_profiles
     set auth_user_id = p_new_auth_user_id,
         last_seen_at = pg_catalog.now()
   where pilot_id = p_pilot_id
     and auth_user_id = p_old_auth_user_id;
  get diagnostics v_rows = row_count;

  if v_rows <> 1 then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'legacy_binding_mismatch');
  end if;

  insert into private.pilot_pin_credentials (pilot_id, auth_user_id, pin_salt, pin_hash)
  values (p_pilot_id, p_new_auth_user_id, p_pin_salt, p_pin_hash);

  return pg_catalog.jsonb_build_object('success', true);
exception
  when unique_violation then
    return pg_catalog.jsonb_build_object('success', false, 'reason', 'credential_conflict');
end;
$function$;

-- Private login lookup. The Edge Function must verify the PIN before issuing a session.
create or replace function public.pilot_pin_login_context(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_matches integer;
  v_result jsonb;
begin
  select pg_catalog.count(*)
    into v_matches
    from private.pilots p
    join private.pilot_profiles pp on pp.pilot_id = p.id
    join private.pilot_pin_credentials c on c.pilot_id = p.id and c.auth_user_id = pp.auth_user_id
   where pg_catalog.regexp_replace(p.phone_e164, '[^0-9]', '', 'g') = pg_catalog.regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
     and p.is_active = true;

  if v_matches <> 1 then
    return pg_catalog.jsonb_build_object('success', false);
  end if;

  select pg_catalog.jsonb_build_object(
      'success', true,
      'pilot_id', p.id,
      'profile_id', pp.id,
      'display_name', pp.display_name,
      'auth_user_id', c.auth_user_id,
      'pin_salt', c.pin_salt,
      'pin_hash', c.pin_hash
    )
    into v_result
    from private.pilots p
    join private.pilot_profiles pp on pp.pilot_id = p.id
    join private.pilot_pin_credentials c on c.pilot_id = p.id and c.auth_user_id = pp.auth_user_id
   where pg_catalog.regexp_replace(p.phone_e164, '[^0-9]', '', 'g') = pg_catalog.regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
     and p.is_active = true
   limit 1;

  return v_result;
end;
$function$;

create or replace function public.pilot_pin_is_locked(p_phone text)
returns boolean
language sql
security definer
set search_path to ''
as $function$
  select coalesce((
    select r.locked_until > pg_catalog.now()
      from private.pilot_pin_rate_limits r
     where r.phone_e164 = p_phone
  ), false);
$function$;

-- Progressive lockout: 5 failures = 15 min, 10 = 1 hour, 15 = 24 hours.
create or replace function public.pilot_pin_record_attempt(p_phone text, p_success boolean)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_attempts integer;
  v_window_started_at timestamptz;
  v_lock_until timestamptz;
begin
  insert into private.pilot_pin_rate_limits(phone_e164)
  values (p_phone)
  on conflict (phone_e164) do nothing;

  select failed_attempts, window_started_at, locked_until
    into v_attempts, v_window_started_at, v_lock_until
    from private.pilot_pin_rate_limits
   where phone_e164 = p_phone
   for update;

  -- A fresh 24-hour window prevents a permanent lockout after an old sequence of failures.
  if v_window_started_at < pg_catalog.now() - interval '24 hours' then
    v_attempts := 0;
    v_window_started_at := pg_catalog.now();
    v_lock_until := null;
  end if;

  if p_success then
    update private.pilot_pin_rate_limits
       set failed_attempts = 0,
           window_started_at = pg_catalog.now(),
           locked_until = null,
           updated_at = pg_catalog.now()
     where phone_e164 = p_phone;
    return pg_catalog.jsonb_build_object('failed_attempts', 0, 'locked_until', null);
  end if;

  v_attempts := coalesce(v_attempts, 0) + 1;
  v_lock_until := case
    when v_attempts >= 15 then pg_catalog.now() + interval '24 hours'
    when v_attempts >= 10 then pg_catalog.now() + interval '1 hour'
    when v_attempts >= 5 then pg_catalog.now() + interval '15 minutes'
    else null
  end;

  update private.pilot_pin_rate_limits
     set failed_attempts = v_attempts,
         window_started_at = v_window_started_at,
         locked_until = v_lock_until,
         updated_at = pg_catalog.now()
   where phone_e164 = p_phone;

  return pg_catalog.jsonb_build_object('failed_attempts', v_attempts, 'locked_until', v_lock_until);
end;
$function$;

create or replace function public.pilot_pin_touch(p_pilot_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  update private.pilot_profiles
     set last_seen_at = pg_catalog.now()
   where pilot_id = p_pilot_id;
end;
$function$;

revoke all on function public.pilot_pin_enrollment_context(text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.pilot_pin_enroll_commit(uuid, uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.pilot_pin_login_context(text) from public, anon, authenticated;
revoke all on function public.pilot_pin_is_locked(text) from public, anon, authenticated;
revoke all on function public.pilot_pin_record_attempt(text, boolean) from public, anon, authenticated;
revoke all on function public.pilot_pin_touch(uuid) from public, anon, authenticated;

grant execute on function public.pilot_pin_enrollment_context(text, text, text, uuid) to service_role;
grant execute on function public.pilot_pin_enroll_commit(uuid, uuid, uuid, text, text) to service_role;
grant execute on function public.pilot_pin_login_context(text) to service_role;
grant execute on function public.pilot_pin_is_locked(text) to service_role;
grant execute on function public.pilot_pin_record_attempt(text, boolean) to service_role;
grant execute on function public.pilot_pin_touch(uuid) to service_role;

notify pgrst, 'reload schema';
commit;
