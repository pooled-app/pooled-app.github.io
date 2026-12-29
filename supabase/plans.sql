-- Pooled: the paid plans. Run after schema.sql and projects.sql (running either of those again brings back their old
-- limits, so run this again after them). Safe to run again.
-- NOT on the live database yet: only on pooled-staging, until sales start (README, "Paid plans").
--
-- paid_plan counts until paid_until. plan = 'pro' is Researcher given by hand, without an end. Nobody can change any of
-- the three from the website: profiles can only be read there.
alter table public.profiles add column if not exists paid_plan text not null default 'student' check (paid_plan in ('student', 'researcher'));
alter table public.profiles add column if not exists paid_until timestamptz;

create or replace function public.plan_of(who uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select case when p.plan = 'pro' then 'researcher' when p.paid_until > now() then p.paid_plan end from public.profiles p where p.id = who), 'free')
$$;
revoke execute on function public.plan_of(uuid) from public, anon, authenticated;

-- Saved analyses: 20 free, 200 for Student, 5,000 for Researcher. The page shows the same numbers: CAP in assets/account.js.
-- People over the number keep what they saved; they only cannot add more.
create or replace function public.analyses_quota()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  cap integer := case public.plan_of(new.user_id) when 'researcher' then 5000 when 'student' then 200 else 20 end;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));   -- one at a time, so saves at once cannot pass together
  if (select count(*) from public.analyses a where a.user_id = new.user_id) >= cap then
    raise exception 'quota: % saved analyses is the limit for this plan', cap using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Saved projects: 2 free, 20 for Student, 50 for Researcher. The page shows the same numbers: HELD in assets/account.js.
create or replace function public.projects_quota()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  cap integer := case public.plan_of(new.user_id) when 'researcher' then 50 when 'student' then 20 else 2 end;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));   -- one at a time, so two saves at once cannot pass together
  if (select count(*) from public.projects p where p.user_id = new.user_id) >= cap then
    raise exception 'project quota: % saved projects is the limit for this plan', cap using errcode = 'P0001';
  end if;
  return new;
end $$;

-- How many free analyses an account has used this month. The page shows and refuses (FREE in assets/runs.js); this only
-- keeps the number, so that it is the same on every device. A person can read it and add one, never take one away.
create table if not exists public.free_runs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  month   date not null,
  used    integer not null
);
alter table public.free_runs enable row level security;
drop policy if exists "Users read their own free analyses" on public.free_runs;
create policy "Users read their own free analyses" on public.free_runs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.free_runs from anon, authenticated;
grant select on public.free_runs to authenticated;

create or replace function public.use_analysis()
returns integer language sql security definer set search_path = '' as $$
  insert into public.free_runs as f (user_id, month, used)
  select auth.uid(), date_trunc('month', now() at time zone 'utc')::date, 1 where auth.uid() is not null
  on conflict (user_id) do update set used = case when f.month = excluded.month then least(f.used + 1, 1000000) else 1 end, month = excluded.month
  returning used
$$;
revoke execute on function public.use_analysis() from public, anon;
grant execute on function public.use_analysis() to authenticated;
