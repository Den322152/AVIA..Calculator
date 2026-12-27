-- AVIA CALCULATOR MAP: city-level presence only.
-- Raw device GPS coordinates are never stored in this table.

create table if not exists public.pilot_city_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  city text not null check (char_length(city) between 1 and 100),
  country text not null default '',
  city_lat double precision not null check (city_lat between -90 and 90),
  city_lng double precision not null check (city_lng between -180 and 180),
  updated_at timestamptz not null default now()
);

create index if not exists pilot_city_presence_updated_at_idx
  on public.pilot_city_presence (updated_at desc);
create index if not exists pilot_city_presence_city_idx
  on public.pilot_city_presence (city, country);

alter table public.pilot_city_presence enable row level security;

-- A pilot can view the shared map only while their own participation record is fresh.
create or replace function public.can_view_pilot_city_presence()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.pilot_city_presence
    where user_id = auth.uid()
      and updated_at > now() - interval '30 minutes'
  );
$$;

revoke all on function public.can_view_pilot_city_presence() from public;
grant execute on function public.can_view_pilot_city_presence() to authenticated;

drop policy if exists "Active map participants can see city presence" on public.pilot_city_presence;
create policy "Active map participants can see city presence"
on public.pilot_city_presence
for select to authenticated
using (
  public.can_view_pilot_city_presence()
  and updated_at > now() - interval '30 minutes'
);

drop policy if exists "Pilots can publish their own city" on public.pilot_city_presence;
create policy "Pilots can publish their own city"
on public.pilot_city_presence
for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Pilots can update their own city" on public.pilot_city_presence;
create policy "Pilots can update their own city"
on public.pilot_city_presence
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Pilots can remove their own city" on public.pilot_city_presence;
create policy "Pilots can remove their own city"
on public.pilot_city_presence
for delete to authenticated
using (auth.uid() = user_id);

grant select, insert, update, delete on public.pilot_city_presence to authenticated;

-- Never trust a display name supplied by the browser. Resolve it from the verified pilot profile.
-- The private.pilot_profiles table is created by the existing pilot-login setup.
create or replace function public.set_verified_pilot_display_name()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  verified_name text;
begin
  select p.display_name
    into verified_name
    from private.pilot_profiles p
   where p.auth_user_id = new.user_id
   limit 1;

  if verified_name is null or char_length(verified_name) < 1 then
    raise exception 'A verified pilot profile is required for MAP participation.';
  end if;

  new.display_name := left(verified_name, 60);
  return new;
end;
$$;

drop trigger if exists pilot_city_presence_verified_name on public.pilot_city_presence;
create trigger pilot_city_presence_verified_name
before insert or update on public.pilot_city_presence
for each row execute function public.set_verified_pilot_display_name();

-- Inactive/closed sessions stop updating heartbeat. Their rows disappear from the map after 30 minutes.
-- A pilot who opts out or revokes browser geolocation has their row deleted by the MAP module.
