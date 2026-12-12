-- Schema, constraints, and row level security for the holiday-rental booking request flow.
-- Dates are date-only. A stay occupies [start_date, end_date).

create extension if not exists btree_gist;

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.settings (
  id smallint primary key default 1 check (id = 1),
  base_nightly_cents integer not null check (base_nightly_cents >= 0),
  cleaning_fee_cents integer not null check (cleaning_fee_cents >= 0),
  extra_guest_fee_cents integer not null check (extra_guest_fee_cents >= 0),
  included_guests integer not null check (included_guests >= 1),
  weekly_discount_percent numeric(5, 2) not null default 0 check (weekly_discount_percent >= 0 and weekly_discount_percent <= 100),
  weekly_discount_min_nights integer not null default 7 check (weekly_discount_min_nights >= 1),
  max_guests integer not null check (max_guests >= 1),
  min_nights integer not null check (min_nights >= 1),
  check_in_time text not null,
  check_out_time text not null,
  allowed_check_in_isodays smallint[] null,
  response_hours integer not null check (response_hours > 0),
  updated_at timestamptz not null default now(),
  check (
    allowed_check_in_isodays is null
    or (
      cardinality(allowed_check_in_isodays) > 0
      and allowed_check_in_isodays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
    )
  )
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date not null,
  end_date date not null,
  nightly_cents integer not null check (nightly_cents >= 0),
  min_nights integer null check (min_nights is null or min_nights >= 1),
  check (start_date <= end_date),
  exclude using gist (daterange(start_date, end_date, '[]') with &&)
);

create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  language text not null,
  arrival date not null,
  departure date not null,
  guests integer not null check (guests >= 1),
  nights integer not null check (nights >= 1),
  accommodation_cents integer not null check (accommodation_cents >= 0),
  cleaning_fee_cents integer not null check (cleaning_fee_cents >= 0),
  extra_guest_fee_cents integer not null check (extra_guest_fee_cents >= 0),
  discount_cents integer not null check (discount_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  breakdown jsonb not null,
  guest_name text not null,
  guest_email text not null,
  guest_phone text not null,
  message text not null default '',
  rules_accepted boolean not null,
  privacy_accepted boolean not null,
  ip_hash text null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  decided_at timestamptz null,
  guest_notified_at timestamptz null,
  check (arrival < departure)
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date not null,
  status text not null check (status in ('booked', 'blocked')),
  source text not null check (source in ('admin', 'airbnb', 'request')),
  note text null,
  request_id uuid null references public.booking_requests (id) on delete set null,
  check (start_date < end_date),
  exclude using gist (daterange(start_date, end_date, '[)') with &&)
);

create index blocks_source_idx on public.blocks (source);
create index booking_requests_email_created_idx on public.booking_requests (guest_email, created_at desc);
create index booking_requests_ip_created_idx on public.booking_requests (ip_hash, created_at desc);
create index booking_requests_status_idx on public.booking_requests (status, created_at desc);

create table public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz null,
  imported integer not null default 0,
  skipped integer not null default 0,
  error text null
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.touch_settings()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger settings_touch
before update on public.settings
for each row execute function public.touch_settings();

-- Public calendar: dates and booked/blocked only. No notes, source, or guest data.
create view public.unavailable_ranges
with (security_invoker = false) as
select
  start_date,
  end_date,
  case when status = 'blocked' then 'blocked' else 'booked' end as status
from public.blocks;

create or replace function public.accept_booking(request_id uuid)
returns public.booking_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.booking_requests;
begin
  select * into req from public.booking_requests where id = request_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if req.status <> 'pending' then
    raise exception 'not_pending' using errcode = 'P0001';
  end if;
  insert into public.blocks (start_date, end_date, status, source, request_id)
  values (req.arrival, req.departure, 'booked', 'request', req.id);
  update public.booking_requests
    set status = 'accepted', decided_at = now()
    where id = req.id
    returning * into req;
  return req;
end;
$$;

create or replace function public.decline_booking(request_id uuid)
returns public.booking_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.booking_requests;
begin
  select * into req from public.booking_requests where id = request_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if req.status <> 'pending' then
    raise exception 'not_pending' using errcode = 'P0001';
  end if;
  update public.booking_requests
    set status = 'declined', decided_at = now()
    where id = req.id
    returning * into req;
  return req;
end;
$$;

create or replace function public.replace_airbnb_blocks(ranges jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  imported integer := 0;
  skipped integer := 0;
  range_start date;
  range_end date;
begin
  delete from public.blocks where source = 'airbnb';
  for item in select value from jsonb_array_elements(coalesce(ranges, '[]'::jsonb))
  loop
    range_start := (item->>'start')::date;
    range_end := (item->>'end')::date;
    if range_start is null or range_end is null or range_start >= range_end then
      skipped := skipped + 1;
      continue;
    end if;
    begin
      insert into public.blocks (start_date, end_date, status, source)
      values (range_start, range_end, 'booked', 'airbnb');
      imported := imported + 1;
    exception
      when exclusion_violation then
        skipped := skipped + 1;
    end;
  end loop;
  return jsonb_build_object('imported', imported, 'skipped', skipped);
end;
$$;

create or replace function public.purge_old_requests()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.booking_requests
  where departure < (current_date - interval '24 months');
$$;

revoke all on function public.accept_booking(uuid) from public, anon, authenticated;
revoke all on function public.decline_booking(uuid) from public, anon, authenticated;
revoke all on function public.replace_airbnb_blocks(jsonb) from public, anon, authenticated;
revoke all on function public.purge_old_requests() from public, anon, authenticated;
grant execute on function public.accept_booking(uuid) to service_role;
grant execute on function public.decline_booking(uuid) to service_role;
grant execute on function public.replace_airbnb_blocks(jsonb) to service_role;
grant execute on function public.purge_old_requests() to service_role;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.seasons enable row level security;
alter table public.blocks enable row level security;
alter table public.booking_requests enable row level security;
alter table public.sync_runs enable row level security;

revoke all on table public.admins from anon, authenticated;
revoke all on table public.blocks from anon, authenticated;
revoke all on table public.booking_requests from anon, authenticated;
revoke all on table public.sync_runs from anon, authenticated;
revoke all on table public.settings from anon, authenticated;
revoke all on table public.seasons from anon, authenticated;

grant select on table public.settings to anon, authenticated;
grant select, insert, update on table public.settings to authenticated;
grant select on table public.seasons to anon, authenticated;
grant select, insert, update, delete on table public.seasons to authenticated;
grant select, insert, update, delete on table public.blocks to authenticated;
grant select on table public.booking_requests to authenticated;
grant select on table public.sync_runs to authenticated;
grant select on public.unavailable_ranges to anon, authenticated;

create policy settings_read on public.settings for select to anon, authenticated using (true);
create policy settings_write on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy seasons_read on public.seasons for select to anon, authenticated using (true);
create policy seasons_write on public.seasons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy blocks_admin_select on public.blocks for select to authenticated using (public.is_admin());
create policy blocks_admin_insert on public.blocks for insert to authenticated
  with check (public.is_admin() and source = 'admin');
create policy blocks_admin_update on public.blocks for update to authenticated
  using (public.is_admin() and source = 'admin')
  with check (public.is_admin() and source = 'admin');
create policy blocks_admin_delete on public.blocks for delete to authenticated
  using (public.is_admin() and source = 'admin');

create policy requests_admin_select on public.booking_requests for select to authenticated using (public.is_admin());
create policy sync_admin_select on public.sync_runs for select to authenticated using (public.is_admin());
