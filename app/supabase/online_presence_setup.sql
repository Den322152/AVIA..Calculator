-- AVIA CALCULATOR: global online pilot presence.
-- No GPS or city data is collected by this feature.
-- A pilot is considered online if their app heartbeat was refreshed in the last 3 minutes.

create table if not exists public.pilot_app_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  updated_at timestamptz not null default now()
);

create index if not exists pilot_app_presence_updated_at_idx
  on public.pilot_app_presence (updated_at desc);

alter table public.pilot_app_presence enable row level security;

create or replace function public.is_verified_pilot_for_online()
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select exists (
    select 1
    from private.pilot_profiles p
    where p.auth_user_id = auth.uid()
      and p.display_name is not null
      and char_length(trim(p.display_name)) > 0
  );
$$;

revoke all on function public.is_verified_pilot_for_online() from public;
revoke all on function public.is_verified_pilot_for_online() from anon;
grant execute on function public.is_verified_pilot_for_online() to authenticated;

create or replace function public.set_verified_online_display_name()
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

  if verified_name is null or char_length(trim(verified_name)) = 0 then
    raise exception 'A verified pilot profile is required for online presence.';
  end if;

  new.display_name := left(trim(verified_name), 60);
  new.updated_at := coalesce(new.updated_at, now());
  return new;
end;
$$;

revoke all on function public.set_verified_online_display_name() from public;

drop trigger if exists pilot_app_presence_verified_name on public.pilot_app_presence;
create trigger pilot_app_presence_verified_name
before insert or update on public.pilot_app_presence
for each row execute function public.set_verified_online_display_name();

drop policy if exists "Verified pilots can see online pilots" on public.pilot_app_presence;
create policy "Verified pilots can see online pilots"
on public.pilot_app_presence
for select to authenticated
using (
  public.is_verified_pilot_for_online()
  and updated_at > now() - interval '3 minutes'
);

drop policy if exists "Verified pilots can publish own online status" on public.pilot_app_presence;
create policy "Verified pilots can publish own online status"
on public.pilot_app_presence
for insert to authenticated
with check (auth.uid() = user_id and public.is_verified_pilot_for_online());

drop policy if exists "Verified pilots can update own online status" on public.pilot_app_presence;
create policy "Verified pilots can update own online status"
on public.pilot_app_presence
for update to authenticated
using (auth.uid() = user_id and public.is_verified_pilot_for_online())
with check (auth.uid() = user_id and public.is_verified_pilot_for_online());

drop policy if exists "Verified pilots can delete own online status" on public.pilot_app_presence;
create policy "Verified pilots can delete own online status"
on public.pilot_app_presence
for delete to authenticated
using (auth.uid() = user_id and public.is_verified_pilot_for_online());

grant select, insert, update, delete on public.pilot_app_presence to authenticated;

comment on table public.pilot_app_presence is
  'AVIA CALCULATOR app online presence. Names come from private.pilot_profiles; no location data is stored. Rows older than 3 minutes are not shown.';
