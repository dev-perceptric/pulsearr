-- PulseARR migration 033: a free plan in place of the 14-day trial (docs/plans.md, section 1). Billing is still off when this
-- runs, so no workspace has a plan or a trial yet.
--
--   workspace_plans.free_events    how many events are free, in all. free_from is how many the workspace had already sent when
--                                  billing reached it, so the beta's own events never use them up
--   free_used(p_ws)                events since then, whatever the month
--   plan_state(p_ws)               'open', 'paid', 'trial', 'free' (until free_events are used) or 'ended'
--   start_plan(p_ws, p_free, p_days, p_companies)   server only, in place of start_trial: once per workspace. One that was
--                                  here before billing also gets p_days with everything, as we told the beta teams
--   plan_names                     the free plan doesn't name companies: each one costs us money to look up
--   create_site                    one website on the free plan
--   due_plan_emails                016's, plus the free events: once near the end and once at the end
--   mcp_read                       028's, with words that fit both ways a plan can be missing

alter table public.workspace_plans alter column trial_ends_at drop not null;
alter table public.workspace_plans add column if not exists free_events int not null default 2500 check (free_events > 0);
alter table public.workspace_plans add column if not exists free_from bigint not null default 0;
alter table public.workspace_plans add column if not exists free_told text check (free_told in ('free-soon', 'free-used'));

create or replace function public.free_used(p_ws uuid) returns bigint
language sql stable security definer set search_path = public as $fn$
  select greatest(coalesce((select sum(u.events) from usage_months u where u.workspace_id = p_ws), 0)
    - coalesce((select p.free_from from workspace_plans p where p.workspace_id = p_ws), 0), 0)::bigint;
$fn$;

create or replace function public.plan_state(p_ws uuid) returns text
language sql stable security definer set search_path = public as $fn$
  select coalesce((
    select case when p.status in ('active', 'trialing', 'past_due') then 'paid' when p.trial_ends_at > now() then 'trial'
                when free_used(p_ws) < p.free_events then 'free' else 'ended' end
    from workspace_plans p where p.workspace_id = p_ws), 'open');
$fn$;

/* Whether this workspace's plan names companies. */
create or replace function public.plan_names(p_ws uuid) returns boolean
language sql stable security definer set search_path = public as $fn$
  select case plan_state(p_ws) when 'paid' then (select p.plan = 'companies' from workspace_plans p where p.workspace_id = p_ws) when 'free' then false when 'ended' then false else true end;
$fn$;

drop function if exists public.start_trial(uuid, int, int);
create or replace function public.start_plan(p_ws uuid, p_free int, p_days int, p_companies int) returns void
language sql security definer set search_path = public as $fn$
  insert into workspace_plans (workspace_id, free_events, free_from, trial_ends_at, companies_limit)
  -- A new workspace is opened the moment it's made, so one older than a day was here before billing.
  select w.id, p_free, (select coalesce(sum(u.events), 0) from usage_months u where u.workspace_id = w.id),
         case when w.created_at < now() - interval '1 day' then now() + make_interval(days => p_days) end, p_companies
  from workspaces w where w.id = p_ws
  on conflict (workspace_id) do nothing;
$fn$;

create or replace function public.plan_usage(p_ws uuid) returns jsonb
language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
    'state', plan_state(w.id), 'names', plan_names(w.id), 'trial_ends_at', p.trial_ends_at, 'customer_id', p.customer_id, 'subscription_id', p.subscription_id,
    'status', p.status, 'plan', p.plan, 'events_limit', p.events_limit, 'companies_limit', coalesce(p.companies_limit, 500), 'every', p.every,
    'free_events', p.free_events, 'free_used', free_used(w.id),
    'period_end', p.period_end, 'ends_at', p.ends_at, 'asked_at', p.asked_at,
    'events', coalesce(u.events, 0), 'companies', coalesce(u.companies, 0),
    'companies_on', w.companies_on, 'companies_europe', w.companies_europe)
  from workspaces w left join workspace_plans p on p.workspace_id = w.id
  left join usage_months u on u.workspace_id = w.id and u.month = this_month()
  where w.id = p_ws;
$fn$;

create or replace function public.due_plan_emails() returns int
language plpgsql security definer set search_path = public as $fn$
declare
  r record;
  n int := 0;
begin
  for r in
    update usage_months u set events_told = p.events_limit from workspace_plans p
    where p.workspace_id = u.workspace_id and u.month = this_month() and plan_state(u.workspace_id) = 'paid'
      and u.events > p.events_limit and u.events_told is distinct from p.events_limit
    returning u.workspace_id, u.month, p.events_limit as lim
  loop
    perform enqueue_job(r.workspace_id, 'plan.email', 'events:' || r.month || ':' || r.lim, jsonb_build_object('about', 'events', 'limit', r.lim));
    n := n + 1;
  end loop;
  for r in
    update usage_months u set companies_told = p.companies_limit from workspace_plans p
    where p.workspace_id = u.workspace_id and u.month = this_month() and plan_names(u.workspace_id)
      and u.companies >= p.companies_limit and u.companies_told is distinct from p.companies_limit
    returning u.workspace_id, u.month, p.companies_limit as lim
  loop
    perform enqueue_job(r.workspace_id, 'plan.email', 'companies:' || r.month || ':' || r.lim, jsonb_build_object('about', 'companies', 'limit', r.lim));
    n := n + 1;
  end loop;
  for r in
    update workspace_plans p set trial_told = true
    where not p.trial_told and p.trial_ends_at between now() and now() + interval '3 days' and plan_state(p.workspace_id) = 'trial'
    returning p.workspace_id, p.trial_ends_at
  loop
    perform enqueue_job(r.workspace_id, 'plan.email', 'trial', jsonb_build_object('about', 'trial', 'ends_at', r.trial_ends_at));
    n := n + 1;
  end loop;
  -- The free events, near the end and at the end. Someone whose trial or plan ends with them long gone has had that said already.
  for r in
    update workspace_plans p set free_told = x.about
    from (select w.workspace_id, w.free_events, case plan_state(w.workspace_id) when 'free' then 'free-soon' else 'free-used' end as about
          from workspace_plans w where w.free_told is distinct from 'free-used' and plan_state(w.workspace_id) in ('free', 'ended') and free_used(w.workspace_id) >= w.free_events * 0.8) x
    where p.workspace_id = x.workspace_id and p.free_told is distinct from x.about
      and (x.about = 'free-soon' or p.free_told = 'free-soon' or (p.trial_ends_at is null and p.subscription_id is null))
    returning p.workspace_id, x.about, p.free_events as lim
  loop
    perform enqueue_job(r.workspace_id, 'plan.email', r.about, jsonb_build_object('about', r.about, 'limit', r.lim));
    n := n + 1;
  end loop;
  return n;
end;
$fn$;

create or replace function public.create_site(p_ws uuid, p_domain text) returns uuid
language plpgsql security definer set search_path = public as $fn$
declare
  d text := lower(trim(coalesce(p_domain, '')));
  v_id uuid;
begin
  if not is_admin(p_ws) then raise exception 'Not allowed'; end if;
  d := regexp_replace(d, '^[a-z]+://', '');
  d := regexp_replace(d, '[/:?#].*$', '');
  d := regexp_replace(d, '^www\.', '');
  if char_length(d) > 253 or d !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$' then
    raise exception 'Use a website address like example.com';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sites:' || p_ws::text, 0));
  if exists (select 1 from sites where workspace_id = p_ws and domain = d) then raise exception 'This website is already added'; end if;
  if plan_state(p_ws) = 'free' and exists (select 1 from sites where workspace_id = p_ws) then raise exception 'The free plan covers one website. Pick a plan to add more'; end if;
  if (select count(*) from sites where workspace_id = p_ws) >= 20 then raise exception 'A workspace can have 20 websites'; end if;
  insert into sites (workspace_id, domain, created_by) values (p_ws, d, auth.uid()) returning id into v_id;
  return v_id;
end;
$fn$;

create or replace function public.mcp_read(p_token text, p_fn text, p_args jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  ws uuid;
  who uuid;
  a jsonb := coalesce(p_args, '{}');
  was_claims text := coalesce(current_setting('request.jwt.claims', true), '');
  was_sub text := coalesce(current_setting('request.jwt.claim.sub', true), '');
  d_from date := (a ->> 'p_from')::date;
  d_to date := (a ->> 'p_to')::date;
  site uuid;
  filters jsonb := nullif(a -> 'p_filters', 'null');
  answer jsonb;
begin
  select g.workspace_id, g.user_id into ws, who from mcp_tokens t join mcp_grants g on g.id = t.grant_id
  where t.hash = p_token and t.kind = 'access' and t.expires_at > now();
  if not found then raise exception 'Not allowed'; end if;

  -- For this call only, as that person: put back below, and rolled back with the transaction if anything fails.
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true);
  -- Some reads lean on row level security, which this function is past, so this check is the one that counts.
  if not coalesce(is_member(ws), false) then raise exception 'Not allowed'; end if;
  if plan_state(ws) = 'ended' then raise exception 'This workspace needs a plan. Pick one in PulseARR to keep asking.'; end if;
  if a ->> 'p_website' is not null then
    select s.id into site from sites s where s.workspace_id = ws and s.domain = lower(a ->> 'p_website');
    if not found then raise exception 'That website isn''t in this workspace'; end if;
  end if;

  case p_fn
    when 'workspace' then
      select jsonb_build_object('name', w.name, 'currency', w.currency, 'new_mrr_goal', w.new_mrr_goal,
        'websites', (select coalesce(jsonb_agg(jsonb_build_object('domain', s.domain, 'last_event_at', s.last_event_at) order by s.created_at), '[]') from sites s where s.workspace_id = ws),
        'stripe_accounts', (select coalesce(jsonb_agg(jsonb_build_object('name', s.account_name, 'status', s.status, 'test_mode', not s.livemode, 'last_synced_at', s.last_synced_at) order by s.created_at), '[]')
          from sources s where s.workspace_id = ws and s.status <> 'disconnected')) into answer
      from workspaces w where w.id = ws;
    when 'metric_summary' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_summary(ws, d_from, d_to) t;
    when 'metric_series' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_series(ws, a ->> 'p_metric', d_from, d_to, a ->> 'p_interval') t;
    when 'metric_movements' then
      select jsonb_agg(to_jsonb(t)) into answer from (select * from metric_movements(ws, a ->> 'p_metric', d_from, d_to) limit 201) t;
    when 'overview' then
      answer := overview(ws, d_from, d_to, coalesce(a ->> 'p_interval', 'day'), site, filters) - 'newest';
    when 'breakdown' then
      select jsonb_agg(to_jsonb(t)) into answer from (select * from explore(ws, a ->> 'p_by', d_from, d_to, site, filters) limit 201) t;
    when 'explore_customers' then
      answer := explore_customers(ws, d_from, d_to, site, filters);
    when 'pages' then
      answer := pages(ws, d_from, d_to, site, filters);
    when 'page' then
      answer := page(ws, a ->> 'p_path', d_from, d_to, site, filters);
    when 'links' then
      answer := links(ws, d_from, d_to, site, filters);
    when 'on_now' then
      answer := on_now(ws, site);
    when 'visitor_list' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_list(ws, coalesce(a ->> 'p_show', 'all'), a ->> 'p_search', (a ->> 'p_before')::timestamptz,
        (a ->> 'p_before_id')::uuid, (a ->> 'p_limit')::int, a ->> 'p_source', site) t;
    when 'visitor_profile' then
      answer := visitor_profile(ws, (a ->> 'p_id')::uuid) - 'company';
    when 'visitor_journey' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_journey(ws, (a ->> 'p_id')::uuid, null, 100) t;
    when 'feed' then
      select jsonb_agg(to_jsonb(t)) into answer from feed(ws, (a ->> 'p_before')::timestamptz, (a ->> 'p_limit')::int) t;
    else
      raise exception 'Unknown read' using errcode = '22023';
  end case;

  perform set_config('request.jwt.claim.sub', was_sub, true);
  perform set_config('request.jwt.claims', was_claims, true);
  return case when answer is null and p_fn not in ('overview', 'visitor_profile') then '[]'::jsonb else answer end;
end;
$fn$;

revoke all on function public.free_used(uuid), public.start_plan(uuid, int, int, int) from public, anon, authenticated;
grant execute on function public.free_used(uuid), public.start_plan(uuid, int, int, int) to service_role;
