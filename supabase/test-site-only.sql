-- ONLY for pooled-staging, the database of the test site. NEVER run this on the live database: it lets people give themselves
-- a paid plan. It is what the plan switch of the test site (assets/test-plan.js) calls. Run after plans.sql.
create or replace function public.test_plan(which text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or which is null or which not in ('free', 'student', 'researcher') then raise exception 'No such plan'; end if;
  update public.profiles set plan = 'free', paid_plan = case which when 'free' then 'student' else which end,
    paid_until = case which when 'free' then null else now() + interval '1 year' end where id = auth.uid();
  delete from public.counted_analyses where user_id = auth.uid();   -- the free analyses start again, so that they can be tried more than once
end $$;
revoke execute on function public.test_plan(text) from public, anon;
grant execute on function public.test_plan(text) to authenticated;
