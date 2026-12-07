-- Birthday Tracker schema
-- Run in Supabase SQL Editor (New query)

create extension if not exists pgcrypto;

create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  note text,
  day integer not null check (day between 1 and 31),
  month integer not null check (month between 1 and 12),
  year integer check (year between 1900 and 2100),
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists birthdays_month_day_idx on public.birthdays (month, day);
create index if not exists birthdays_name_idx on public.birthdays (name);

-- Required for `upsert(..., { onConflict: "endpoint" })`.
-- Works even if the table already existed without the constraint.
create unique index if not exists push_subscriptions_endpoint_key
  on public.push_subscriptions (endpoint);

-- Add data-integrity constraints to pre-existing tables (idempotent).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'birthdays_day_check'
  ) then
    alter table public.birthdays
      add constraint birthdays_day_check check (day between 1 and 31);
  end if;
exception when others then
  raise notice 'No se pudo crear birthdays_day_check: %', sqlerrm;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'birthdays_month_check'
  ) then
    alter table public.birthdays
      add constraint birthdays_month_check check (month between 1 and 12);
  end if;
exception when others then
  raise notice 'No se pudo crear birthdays_month_check: %', sqlerrm;
end $$;

-- Optional helper (not required by the app, but documented/handy)
create or replace function public.upcoming_birthdays(days_ahead integer default 7)
returns table (
  id uuid,
  name text,
  note text,
  day integer,
  month integer,
  year integer,
  days_until integer
)
language sql
stable
as $$
  with today as (
    select current_date as d
  ),
  normalized as (
    select
      b.id, b.name, b.note, b.day, b.month, b.year,
      (
        make_date(extract(year from t.d)::int, b.month, 1)
        + make_interval(days => least(
            b.day,
            extract(day from (
              date_trunc('month', make_date(extract(year from t.d)::int, b.month, 1))
              + interval '1 month' - interval '1 day'
            ))::int
          ) - 1)
      )::date as this_year
    from public.birthdays b, today t
  ),
  scheduled as (
    select
      id, name, note, day, month, year,
      case
        when this_year < (select d from today)
          then (this_year + interval '1 year')::date
        else this_year
      end as next_date
    from normalized
  )
  select
    id, name, note, day, month, year,
    (next_date - (select d from today))::int as days_until
  from scheduled
  where (next_date - (select d from today)) between 0 and days_ahead
  order by days_until, month, day, name;
$$;

-- Security: the app uses the service_role key from server-side API routes.
-- Enable RLS and do not expose write access to anon/authenticated clients.
alter table public.birthdays enable row level security;
alter table public.push_subscriptions enable row level security;

-- No policies are created on purpose: anon/authenticated have no access.
-- service_role bypasses RLS for server-side operations.
