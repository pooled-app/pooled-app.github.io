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

-- The free analyses an account has used, one row each: short codes of the studies' names (codes() in assets/runs.js), never the
-- names or the table, and when it was first run. It has nothing to do with the saved analyses, so deleting one of those leaves it
-- here; only deleting the account removes it. The page shows and refuses (FREE in assets/runs.js); this remembers and recognises. A
-- person can read their own and add to them, never change one or take one away.
create table if not exists public.counted_analyses (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  first_run timestamptz not null default now(),
  studies   text[] not null
);
create index if not exists counted_analyses_user on public.counted_analyses (user_id);
alter table public.counted_analyses enable row level security;
drop policy if exists "Users read their own counted analyses" on public.counted_analyses;
create policy "Users read their own counted analyses" on public.counted_analyses for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.counted_analyses from anon, authenticated;
grant select on public.counted_analyses to authenticated;

-- The same analysis (30% or more of the studies the same, of the shorter list, as same() in assets/runs.js) gets the new studies
-- added; any other becomes a row. At most 1,000 rows a person and 5,000 studies a row, far above real use, so nobody can fill the database.
create or replace function public.use_analysis(list text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  codes text[];
  known bigint;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if cardinality(list) > 5000 then raise exception 'too many studies' using errcode = '22023'; end if;
  select array_agg(distinct x) into codes from unnest(list) x;
  if codes is null or exists (select 1 from unnest(codes) x where x is null or x !~ '^[0-9a-z]{1,7}$') then raise exception 'not a list of studies' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 2));   -- one at a time, so one analysis sent from two tabs is counted once
  select r.id into known from public.counted_analyses r where r.user_id = me
    and (select count(*) from unnest(r.studies) x where x = any (codes)) * 10 >= least(cardinality(r.studies), cardinality(codes)) * 3 order by r.id limit 1;
  if known is not null then
    update public.counted_analyses r set studies = (select array_agg(distinct x) from unnest(r.studies || codes) x)
      where r.id = known and not r.studies @> codes and cardinality(r.studies) + cardinality(codes) <= 5000;
  elsif (select count(*) from public.counted_analyses r where r.user_id = me) < 1000 then
    insert into public.counted_analyses (user_id, studies) values (me, codes);
  end if;
end $$;
revoke execute on function public.use_analysis(text[]) from public, anon;
grant execute on function public.use_analysis(text[]) to authenticated;
