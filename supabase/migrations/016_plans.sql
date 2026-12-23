-- PulseARR migration 016: plans, what each workspace uses in a month, and the companies behind its visitors
-- (docs/plans.md). Billing and company names are both off until the server has their settings, and every workspace
-- that exists today keeps working as it does now.
--
--   workspace_plans        one row per workspace once billing is on: its trial, and what Stripe says it pays for
--   usage_months           events counted and companies named, per workspace and month (UTC). Exact: one more per event kept
--   company_months         which companies were named in a month, so each counts once
--   workspaces.companies_on, companies_europe    whether to name companies, and whether for visitors in Europe too
--   site_companies         one per company seen by a workspace. Visitors point at theirs (site_visitors.company_id)
--   company_watchers       who gets an email when a company comes back
--   company_profiles       a company's name, industry and size, shared by every workspace. No visitor in it
--   company_networks       which company a network belongs to, by a salted hash of the address, for 30 days. The address
--                          itself is never stored
--
--   plan_state(p_ws)                        'open' (billing isn't on), 'trial', 'paid' or 'ended'
--   start_trial(p_ws, p_days, p_companies)  server only: once per workspace
--   plan_usage(p_ws)                        server only: the plan and this month's use, for the app
--   billing_customer(p_ws, p_customer)      server only: keep the workspace's Stripe customer. The first one stays
--   save_subscription(p_customer, p_asked, p_sub)  server only: what Stripe said when asked at p_asked. An older answer
--                                           never replaces a newer one, so events may come twice and in any order
--   due_plan_emails()                       server only: queue the emails about limits and trials that are due, once each
--   take_company(p_key, p_vid, p_net)       server only: name one visitor's company. 'known' (done), 'ask' (the caller
--                                           looks the network up, then answer_company), 'wait' (another request is
--                                           asking), 'full' (this month's companies are used) or 'off'
--   answer_company(p_net, p_domain)         server only: what the lookup said; null for no company
--   companies_to_profile, save_profiles     server only: the worker fills in names, industries and sizes
--   company_list, company_profile           what the Companies screens read
--   set_companies, watch_company, delete_company   what people change
--   collect()          also counts the event, says 'look' when the visitor's company should be looked up, and tells the
--                      worker when a watched company comes back
--   visitor_companies(p_ws, p_ids)          the company behind each row of the visitors list
--   visitor_profile    also says the visitor's company
--   delete_workspace   says to cancel the plan first, so nobody pays for a workspace that's gone

-- Tables -----------------------------------------------------------------------

alter table public.workspaces add column if not exists companies_on boolean not null default false;
alter table public.workspaces add column if not exists companies_europe boolean not null default false;

create table if not exists public.workspace_plans (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  trial_ends_at timestamptz not null,
  trial_told boolean not null default false,
  customer_id text unique,
  subscription_id text,
  status text, -- Stripe's own word; null before the first payment
  plan text check (plan in ('analytics', 'companies')),
  events_limit int check (events_limit > 0),
  companies_limit int not null check (companies_limit >= 0),
  every text check (every in ('month', 'year')),
  period_end timestamptz,
  ends_at timestamptz, -- canceled: works until then
  asked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.usage_months (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  month date not null,
  events bigint not null default 0,
  companies int not null default 0,
  -- The limit the last email was about, so a bigger plan can be told again.
  events_told int,
  companies_told int,
  primary key (workspace_id, month)
);
create table if not exists public.company_months (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  month date not null,
  domain text not null,
  primary key (workspace_id, month, domain)
);

create table if not exists public.company_profiles (
  domain text primary key check (char_length(domain) <= 253),
  name text,
  industry text,
  size text,
  city text,
  country text,
  checked_at timestamptz not null default now()
);
create table if not exists public.company_networks (
  net text primary key,
  domain text,
  checked_at timestamptz,
  asked_at timestamptz not null default now()
);
create index if not exists company_networks_checked on public.company_networks (coalesce(checked_at, asked_at));

create table if not exists public.site_companies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  domain text not null check (char_length(domain) <= 253),
  created_at timestamptz not null default now(),
  unique (workspace_id, domain)
);
create index if not exists site_companies_domain on public.site_companies (domain);
create table if not exists public.company_watchers (
  company_id uuid not null references public.site_companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index if not exists company_watchers_user on public.company_watchers (user_id);

alter table public.site_visitors add column if not exists company_id uuid references public.site_companies (id) on delete set null;
alter table public.site_visitors add column if not exists company_checked_at timestamptz;
create index if not exists site_visitors_company on public.site_visitors (company_id) where company_id is not null;

-- Server only: the screens read through the functions below, a page at a time.
alter table public.workspace_plans enable row level security;
alter table public.usage_months enable row level security;
alter table public.company_months enable row level security;
alter table public.company_profiles enable row level security;
alter table public.company_networks enable row level security;
alter table public.site_companies enable row level security;
alter table public.company_watchers enable row level security;
revoke all on public.workspace_plans, public.usage_months, public.company_months, public.company_profiles, public.company_networks, public.site_companies, public.company_watchers from public, anon, authenticated;
grant all on public.workspace_plans, public.usage_months, public.company_months, public.company_profiles, public.company_networks, public.site_companies, public.company_watchers to service_role;

-- This month's events so far. Only for months with no count yet, so running this again never changes one.
insert into public.usage_months (workspace_id, month, events)
select e.workspace_id, date_trunc('month', now() at time zone 'utc')::date, count(*)
from public.site_events e where e.at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
group by 1
on conflict (workspace_id, month) do nothing;

-- Plans ------------------------------------------------------------------------

create or replace function public.this_month() returns date
language sql stable as $fn$ select date_trunc('month', now() at time zone 'utc')::date $fn$;

create or replace function public.plan_state(p_ws uuid) returns text
language sql stable security definer set search_path = public as $fn$
  select coalesce((
    select case when p.status in ('active', 'trialing', 'past_due') then 'paid' when p.trial_ends_at > now() then 'trial' else 'ended' end
    from workspace_plans p where p.workspace_id = p_ws), 'open');
$fn$;

/* Whether this workspace's plan names companies. */
create or replace function public.plan_names(p_ws uuid) returns boolean
language sql stable security definer set search_path = public as $fn$
  select case plan_state(p_ws) when 'ended' then false when 'paid' then (select p.plan = 'companies' from workspace_plans p where p.workspace_id = p_ws) else true end;
$fn$;

create or replace function public.start_trial(p_ws uuid, p_days int, p_companies int) returns void
language sql security definer set search_path = public as $fn$
  insert into workspace_plans (workspace_id, trial_ends_at, companies_limit)
  select id, now() + make_interval(days => p_days), p_companies from workspaces where id = p_ws
  on conflict (workspace_id) do nothing;
$fn$;

create or replace function public.plan_usage(p_ws uuid) returns jsonb
language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
    'state', plan_state(w.id), 'names', plan_names(w.id), 'trial_ends_at', p.trial_ends_at, 'customer_id', p.customer_id, 'subscription_id', p.subscription_id,
    'status', p.status, 'plan', p.plan, 'events_limit', p.events_limit, 'companies_limit', coalesce(p.companies_limit, 500), 'every', p.every,
    'period_end', p.period_end, 'ends_at', p.ends_at, 'asked_at', p.asked_at,
    'events', coalesce(u.events, 0), 'companies', coalesce(u.companies, 0),
    'companies_on', w.companies_on, 'companies_europe', w.companies_europe)
  from workspaces w left join workspace_plans p on p.workspace_id = w.id
  left join usage_months u on u.workspace_id = w.id and u.month = this_month()
  where w.id = p_ws;
$fn$;

create or replace function public.billing_customer(p_ws uuid, p_customer text) returns text
language sql security definer set search_path = public as $fn$
  update workspace_plans set customer_id = coalesce(customer_id, p_customer) where workspace_id = p_ws returning customer_id;
$fn$;

create or replace function public.save_subscription(p_customer text, p_asked timestamptz, p_sub jsonb) returns boolean
language plpgsql security definer set search_path = public as $fn$
begin
  if p_sub is null then
    update workspace_plans set asked_at = p_asked where customer_id = p_customer and subscription_id is null and (asked_at is null or asked_at < p_asked);
  else
    update workspace_plans set
      subscription_id = p_sub ->> 'id', status = p_sub ->> 'status', plan = p_sub ->> 'plan', events_limit = (p_sub ->> 'events_limit')::int,
      companies_limit = (p_sub ->> 'companies_limit')::int, every = p_sub ->> 'every', period_end = (p_sub ->> 'period_end')::timestamptz,
      ends_at = (p_sub ->> 'ends_at')::timestamptz, asked_at = p_asked
    where customer_id = p_customer and (asked_at is null or asked_at < p_asked);
  end if;
  return exists (select 1 from workspace_plans where customer_id = p_customer);
end;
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
  return n;
end;
$fn$;

create or replace function public.delete_workspace(p_ws uuid) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  if not is_owner(p_ws) then raise exception 'Not allowed'; end if;
  if plan_state(p_ws) = 'paid' and exists (select 1 from workspace_plans where workspace_id = p_ws and ends_at is null) then
    raise exception 'Cancel your plan first, so you aren''t charged again';
  end if;
  delete from workspaces where id = p_ws; -- members, invites, jobs and usage go with it
end;
$fn$;

-- Naming companies -------------------------------------------------------------

/* The EU, the rest of the EEA, the UK and Switzerland. A visitor whose country isn't known counts as one of them. */
create or replace function public.in_europe(p_country text) returns boolean
language sql immutable parallel safe as $fn$
  select p_country is null or p_country = any (array['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL',
    'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH']);
$fn$;

/* A watched company is back: one email a day for each, a little later so it can say what they read. */
create or replace function public.company_came(p_company uuid) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  ws uuid;
  k text := p_company::text || ':' || (now() at time zone 'utc')::date;
begin
  if not exists (select 1 from company_watchers where company_id = p_company) then return; end if;
  select workspace_id into ws from site_companies where id = p_company;
  if exists (select 1 from jobs where workspace_id = ws and kind = 'company.alert' and key = k) then return; end if;
  perform enqueue_job(ws, 'company.alert', k, jsonb_build_object('company_id', p_company, 'since', now() - interval '1 minute'), 600);
end;
$fn$;

create or replace function public.take_company(p_key text, p_vid uuid, p_net text) returns text
language plpgsql security definer set search_path = public as $fn$
declare
  s record;
  v record;
  seen company_networks%rowtype;
  lim int;
  used int;
  is_new boolean;
  v_company uuid;
begin
  select x.workspace_id, x.id, w.companies_on, w.companies_europe into s from sites x join workspaces w on w.id = x.workspace_id where x.key = p_key;
  if not found or not s.companies_on or not plan_names(s.workspace_id) then return 'off'; end if;
  -- The visitor first and this month's count after, the same order collect() takes them in.
  select x.id, x.country, x.company_id, x.company_checked_at into v from site_visitors x where x.site_id = s.id and x.vid = p_vid for no key update;
  if not found or (in_europe(v.country) and not s.companies_europe) then return 'off'; end if;
  if v.company_checked_at > now() - interval '30 days' then return 'known'; end if;

  insert into usage_months (workspace_id, month) values (s.workspace_id, this_month()) on conflict (workspace_id, month) do nothing;
  select coalesce((select companies_limit from workspace_plans where workspace_id = s.workspace_id), 500) into lim;
  select companies into used from usage_months where workspace_id = s.workspace_id and month = this_month() for no key update;

  select * into seen from company_networks where net = p_net;
  if seen.checked_at is null or seen.checked_at < now() - interval '30 days' then
    if used >= lim then return 'full'; end if;
    insert into company_networks as n (net, asked_at) values (p_net, now())
    on conflict (net) do update set asked_at = now()
      where (n.checked_at is null or n.checked_at < now() - interval '30 days') and n.asked_at < now() - interval '1 minute';
    return case when found then 'ask' else 'wait' end;
  end if;

  -- No company, or the team's own: nothing to name, and nothing counted.
  if seen.domain is null or exists (select 1 from sites x where x.workspace_id = s.workspace_id and (seen.domain = x.domain or right(seen.domain, char_length(x.domain) + 1) = '.' || x.domain or right(x.domain, char_length(seen.domain) + 1) = '.' || seen.domain)) then
    update site_visitors set company_id = null, company_checked_at = now() where id = v.id;
    return 'known';
  end if;
  if not exists (select 1 from company_months where workspace_id = s.workspace_id and month = this_month() and domain = seen.domain) then
    if used >= lim then return 'full'; end if;
    insert into company_months (workspace_id, month, domain) values (s.workspace_id, this_month(), seen.domain);
    update usage_months set companies = companies + 1 where workspace_id = s.workspace_id and month = this_month();
  end if;
  insert into site_companies (workspace_id, domain) values (s.workspace_id, seen.domain) on conflict (workspace_id, domain) do nothing returning id into v_company;
  is_new := v_company is not null;
  if v_company is null then select id into v_company from site_companies where workspace_id = s.workspace_id and domain = seen.domain; end if;
  update site_visitors set company_id = v_company, company_checked_at = now() where id = v.id;
  if not exists (select 1 from company_profiles where domain = seen.domain and checked_at > now() - interval '180 days') then
    perform enqueue_job(null, 'company.profiles', 'all', '{}', 20);
  end if;
  if not is_new and v.company_id is distinct from v_company then perform company_came(v_company); end if;
  return 'known';
end;
$fn$;

create or replace function public.answer_company(p_net text, p_domain text) returns void
language sql security definer set search_path = public as $fn$
  insert into company_networks (net, domain, checked_at) values (p_net, p_domain, now())
  on conflict (net) do update set domain = excluded.domain, checked_at = now();
$fn$;

create or replace function public.companies_to_profile(p_limit int default 25) returns setof text
language sql stable security definer set search_path = public as $fn$
  select c.domain from site_companies c left join company_profiles p on p.domain = c.domain
  where p.domain is null or p.checked_at < now() - interval '180 days'
  group by c.domain order by min(c.created_at) limit least(greatest(coalesce(p_limit, 25), 1), 100);
$fn$;

/* p_rows: [{domain, name, industry, size, city, country}]. One with nothing but its domain wasn't found, and isn't asked for again for a while. */
create or replace function public.save_profiles(p_rows jsonb) returns void
language sql security definer set search_path = public as $fn$
  insert into company_profiles (domain, name, industry, size, city, country)
  select distinct on (r ->> 'domain') r ->> 'domain', r ->> 'name', r ->> 'industry', r ->> 'size', r ->> 'city', r ->> 'country' from jsonb_array_elements(p_rows) r
  on conflict (domain) do update set name = coalesce(excluded.name, company_profiles.name), industry = coalesce(excluded.industry, company_profiles.industry),
    size = coalesce(excluded.size, company_profiles.size), city = coalesce(excluded.city, company_profiles.city), country = coalesce(excluded.country, company_profiles.country), checked_at = now();
$fn$;

-- Collecting (013, plus the count, the company and watched companies) -----------

create or replace function public.collect(p_key text, p_host text, p_ip_hash text, p_event jsonb) returns text
language plpgsql security definer set search_path = public as $fn$
declare
  s record;
  v site_visitors%rowtype;
  v_vid uuid := (p_event ->> 'vid')::uuid;
  v_sid uuid := (p_event ->> 'sid')::uuid;
  v_kind text := p_event ->> 'kind';
  v_user text := nullif(p_event ->> 'user_id', '');
  t jsonb := p_event -> 'touch';
  v_direct boolean := coalesce(t ->> 'channel', 'Direct') = 'Direct';
  is_new boolean := false;
  new_visit boolean := false;
  counted boolean := true;
  p record;
  relink boolean := false;
begin
  select x.id, x.workspace_id, x.domain, x.last_event_at, w.companies_on, w.companies_europe,
         -- Room for a busy day on every plan: 50,000 events, or a quarter of a month's.
         greatest(50000, coalesce((select pl.events_limit from workspace_plans pl where pl.workspace_id = x.workspace_id and pl.status in ('active', 'trialing', 'past_due')), 0) / 4) as a_day
    into s from sites x join workspaces w on w.id = x.workspace_id where x.key = p_key;
  if not found then return 'unknown'; end if;
  -- Only the site itself and its subdomains.
  if p_host is distinct from s.domain and right(coalesce(p_host, ''), char_length(s.domain) + 1) <> '.' || s.domain then return 'unknown'; end if;
  -- A browser on a rented server is almost always a bot. Someone who signed in there is a person, so they and what they
  -- do afterwards count.
  if (p_event ->> 'hosting')::boolean and v_kind <> 'identify'
     and not exists (select 1 from site_visitors x where x.site_id = s.id and x.vid = v_vid and x.person_id is not null) then
    return 'skipped';
  end if;
  if not take_rate('collect:' || p_ip_hash, 300, 60) then return 'busy'; end if;
  if not take_rate('collect-site:' || s.id::text, s.a_day, 86400) then
    update sites set limited_at = now() where id = s.id and (limited_at is null or limited_at < now() - interval '1 minute');
    return 'busy';
  end if;

  insert into site_visitors (site_id, workspace_id, vid, first_channel, first_source, first_medium, first_campaign, first_landing,
                             last_channel, last_source, last_campaign, device, browser, os, country)
  values (s.id, s.workspace_id, v_vid, coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'medium', t ->> 'campaign',
          coalesce(t ->> 'landing', p_event ->> 'path'), coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'campaign',
          p_event ->> 'device', p_event ->> 'browser', p_event ->> 'os', p_event ->> 'country')
  on conflict (site_id, vid) do nothing returning true into is_new;
  -- NO KEY UPDATE: a customer being linked to this visitor (a foreign key check) never waits on it.
  select * into v from site_visitors where site_id = s.id and vid = v_vid for no key update;
  if not found then return 'duplicate'; end if; -- deleted this moment
  relink := coalesce(is_new, false);

  if v_kind = 'identify' then
    if v_user is null then return 'unknown'; end if;
    counted := false;
    insert into site_people as sp (site_id, workspace_id, user_id, email, name, traits)
    values (s.id, s.workspace_id, v_user, p_event ->> 'email', p_event ->> 'name', coalesce(p_event -> 'props', '{}'))
    on conflict (site_id, user_id) do nothing;
    select id, email into p from site_people where site_id = s.id and user_id = v_user for no key update;
    if not found then return 'duplicate'; end if;
    update site_people set email = coalesce(p_event ->> 'email', email), name = coalesce(p_event ->> 'name', name),
      traits = traits || coalesce(p_event -> 'props', '{}'), last_seen = now() where id = p.id;
    if p_event ->> 'email' is not null and lower(p_event ->> 'email') is distinct from lower(p.email) then relink := true; end if;
    if v.person_id is null then
      update site_visitors set person_id = p.id, last_seen = now() where id = v.id;
      insert into site_events (site_id, workspace_id, visitor_id, eid, sid, kind, path)
      values (s.id, s.workspace_id, v.id, (p_event ->> 'eid')::uuid, v_sid, 'identify', p_event ->> 'path') on conflict (site_id, eid) do nothing;
      counted := found;
      relink := true;
    end if;
    -- A browser that already belongs to someone else keeps its person: one person's journey never moves to another.
  else
    new_visit := not exists (select 1 from site_events where visitor_id = v.id and sid = v_sid and kind <> 'identify');
    insert into site_events (site_id, workspace_id, visitor_id, eid, sid, kind, name, path, source, props)
    values (s.id, s.workspace_id, v.id, (p_event ->> 'eid')::uuid, v_sid, v_kind, case when v_kind = 'goal' then p_event ->> 'name' end, p_event ->> 'path',
            case when new_visit then coalesce(t ->> 'source', 'Direct') end, coalesce(p_event -> 'props', '{}'))
    on conflict (site_id, eid) do nothing;
    if not found then return 'duplicate'; end if;
    if new_visit then
      insert into site_visitor_days (visitor_id, day, site_id, workspace_id) values (v.id, (now() at time zone 'utc')::date, s.id, s.workspace_id) on conflict (visitor_id, day) do nothing;
    end if;
    update site_visitors set
      last_seen = now(),
      sessions = sessions + new_visit::int,
      pageviews = pageviews + (v_kind = 'pageview')::int,
      last_channel = case when new_visit and not v_direct then t ->> 'channel' else last_channel end,
      last_source = case when new_visit and not v_direct then t ->> 'source' else last_source end,
      last_campaign = case when new_visit and not v_direct then t ->> 'campaign' else last_campaign end,
      device = coalesce(p_event ->> 'device', device), browser = coalesce(p_event ->> 'browser', browser), os = coalesce(p_event ->> 'os', os),
      country = coalesce(p_event ->> 'country', country)
    where id = v.id;
    if v.person_id is not null then update site_people set last_seen = now() where id = v.person_id; end if;
  end if;

  if relink then perform link_visitor(v.id); end if;
  if new_visit and v.company_id is not null then perform company_came(v.company_id); end if;
  if s.last_event_at is null or s.last_event_at < now() - interval '1 minute' then
    -- Skipped when another event is writing it: it's only "last seen a minute ago".
    update sites set last_event_at = now() where id = (select id from sites where id = s.id for no key update skip locked);
  end if;
  -- Last, because every event of the workspace waits here for the one before it.
  if counted then
    insert into usage_months as u (workspace_id, month, events) values (s.workspace_id, this_month(), 1)
    on conflict (workspace_id, month) do update set events = u.events + 1;
  end if;
  if v_kind = 'pageview' and s.companies_on and not coalesce((p_event ->> 'hosting')::boolean, false)
     and (v.company_checked_at is null or v.company_checked_at < now() - interval '30 days')
     and (s.companies_europe or not in_europe(coalesce(p_event ->> 'country', v.country))) and plan_names(s.workspace_id) then
    return 'look';
  end if;
  return 'ok';
end;
$fn$;

/* As in 012, plus networks after 30 days, companies nobody visits from any more, and last quarter's counts of them. */
create or replace function public.prune_visits(p_limit int default 5000) returns int
language plpgsql security definer set search_path = public as $fn$
declare
  lim int := greatest(coalesce(p_limit, 5000), 1);
  total int := 0;
  n int;
begin
  delete from site_events where id in (select e.id from site_events e where e.at < now() - interval '13 months' order by e.at limit lim);
  get diagnostics n = row_count;
  total := total + n;
  -- Only the days that just passed 90: older rows still here belong to people we keep, and needn't be read again. A
  -- worker that was off for more than 30 days leaves the rest to the 13 months above.
  delete from site_events where id in (
    select e.id from site_events e join site_visitors v on v.id = e.visitor_id
    where e.at < now() - interval '90 days' and e.at > now() - interval '120 days' and v.person_id is null
      and not exists (select 1 from site_customers c where c.visitor_id = v.id)
    order by e.at limit lim);
  get diagnostics n = row_count;
  total := total + n;
  delete from site_visitor_days where (visitor_id, day) in (select x.visitor_id, x.day from site_visitor_days x where x.day < (now() at time zone 'utc' - interval '13 months')::date limit lim);
  get diagnostics n = row_count;
  total := total + n;
  delete from site_visitors where id in (
    select v.id from site_visitors v
    where v.person_id is null and v.last_seen < now() - interval '13 months' and not exists (select 1 from site_customers c where c.visitor_id = v.id)
    limit lim);
  get diagnostics n = row_count;
  total := total + n;
  delete from company_networks where net in (select x.net from company_networks x where coalesce(x.checked_at, x.asked_at) < now() - interval '30 days' limit lim);
  get diagnostics n = row_count;
  total := total + n;
  delete from site_companies where id in (
    select c.id from site_companies c where c.created_at < now() - interval '1 day' and not exists (select 1 from site_visitors v where v.company_id = c.id) limit lim);
  get diagnostics n = row_count;
  total := total + n;
  delete from company_months where (workspace_id, month, domain) in (select x.workspace_id, x.month, x.domain from company_months x where x.month < this_month() - interval '3 months' limit lim);
  get diagnostics n = row_count;
  return total + n;
end;
$fn$;

-- Companies on screen ----------------------------------------------------------

/* What each company did lately and what it's worth. The points of one company add up to its score, which stops at 100.
   Something done today counts in full, and half as much every 14 days after. Each rule has a most it can give, so a
   big office where fifty people read the blog doesn't look ready to buy. */
create or replace function public.company_points(p_ws uuid, p_company uuid default null) returns table (company_id uuid, rule text, times int, points int)
language sql stable security definer set search_path = public set jit = off as $fn$
  with ev as (
    select v.company_id as c, coalesce(v.person_id, v.id) as who, e.visitor_id, e.sid, e.at, e.kind, lower(e.name) as name, lower(e.path) as path
    from site_visitors v join site_events e on e.visitor_id = v.id
    where v.workspace_id = p_ws and v.company_id is not null and (p_company is null or v.company_id = p_company)
      and e.at > now() - interval '90 days' and e.kind <> 'identify'
  ),
  pages as (
    select ev.*, path ~ '(^|/)(demo|book-a-demo|request-a-demo|get-a-demo|contact-sales)(/|$)' as demo, path ~ '(^|/)(pricing|plans)(/|$)' as pricing,
           path ~ '(^|/)(compare|vs|alternatives?)(/|$)|-vs-' as compare
    from ev where kind = 'pageview'
  ),
  visits as (
    select c, visitor_id, sid, min(at) as at, bool_or(demo) as demo, bool_or(pricing) as pricing, bool_or(compare) as compare from pages group by c, visitor_id, sid
  ),
  touches as (
    select c, case when name ~ 'demo|contact|sales|quote|trial|book|talk' then 'ask' else 'goal' end as rule, at from ev where kind = 'goal'
    union all select c, 'demo', at from visits where demo
    union all select c, 'pricing', at from visits where pricing
    union all select c, 'compare', at from visits where compare
    union all select x.c, 'people', x.at from (select c, min(at) as at, row_number() over (partition by c order by min(at), who) as n from ev group by c, who) x where x.n > 1
    union all select x.c, 'return', x.at from (select c, min(at) as at, row_number() over (partition by c order by min(at)) as n from ev group by c, (at at time zone 'utc')::date) x where x.n > 1
    union all select v.company_id, 'ai', v.first_seen from site_visitors v
      where v.workspace_id = p_ws and v.company_id is not null and (p_company is null or v.company_id = p_company) and v.first_channel = 'AI search' and v.first_seen > now() - interval '90 days'
    union all select x.c, 'read', x.at from (select c, at, row_number() over (partition by c order by at desc) as n from pages where not (demo or pricing or compare)) x where x.n <= 10
  )
  select t.c, t.rule, count(*)::int,
         least(case t.rule when 'ask' then 60 when 'demo' then 45 when 'goal' then 40 when 'pricing' then 36 when 'people' then 20 when 'return' then 18 when 'compare' then 16 when 'ai' then 3 else 10 end,
         round(sum((case t.rule when 'ask' then 30 when 'goal' then 20 when 'demo' then 15 when 'pricing' then 12 when 'people' then 10 when 'compare' then 8 when 'return' then 6 when 'ai' then 3 else 1 end)
                   * power(0.5, extract(epoch from now() - t.at) / 86400 / 14))))::int
  from touches t group by t.c, t.rule;
$fn$;

/* Companies seen in the last 90 days, the likeliest buyers first. */
create or replace function public.company_list(p_ws uuid, p_show text default 'all', p_search text default null, p_offset int default 0, p_limit int default 50)
returns table (id uuid, domain text, name text, industry text, size text, city text, country text, score int, people bigint, visits bigint, pageviews bigint,
  source text, first_seen timestamptz, last_seen timestamptz, customers bigint, mrr bigint, watched boolean)
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  q text := nullif(trim(coalesce(p_search, '')), '');
begin
  if p_show is null or p_show not in ('all', 'ready', 'watched') then raise exception 'Pick all, ready or watched'; end if;
  if not coalesce(is_member(p_ws), false) then return; end if;
  if q is not null then q := '%' || replace(replace(replace(lower(q), '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  return query
  with who as (
    select v.company_id as c, count(distinct coalesce(v.person_id, v.id)) as people, sum(v.sessions)::bigint as visits, sum(v.pageviews)::bigint as pageviews,
           (array_agg(v.first_source order by v.first_seen, v.id))[1] as source, min(v.first_seen) as first_seen, max(v.last_seen) as last_seen
    from site_visitors v where v.workspace_id = p_ws and v.company_id is not null group by v.company_id having max(v.last_seen) > now() - interval '90 days'
  ),
  score as (select x.company_id as c, least(100, sum(x.points))::int as score from company_points(p_ws) x group by x.company_id),
  paid as (
    select v.company_id as c, count(distinct (k.source_id, k.customer_id)) as customers from site_customers k join site_visitors v on v.id = k.visitor_id
    where k.workspace_id = p_ws and v.company_id is not null group by v.company_id
  )
  select k.id, k.domain, f.name, f.industry, f.size, f.city, f.country, coalesce(s.score, 0), w.people, w.visits, w.pageviews, w.source, w.first_seen, w.last_seen,
         coalesce(paid.customers, 0),
         coalesce((select sum(d.mrr) from site_customers c join site_visitors v on v.id = c.visitor_id join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
                   where v.company_id = k.id), 0)::bigint,
         exists (select 1 from company_watchers a where a.company_id = k.id and a.user_id = auth.uid())
  from who w join site_companies k on k.id = w.c left join company_profiles f on f.domain = k.domain left join score s on s.c = w.c left join paid on paid.c = w.c
  where (q is null or k.domain like q or lower(f.name) like q)
    and (p_show <> 'ready' or (coalesce(s.score, 0) >= 60 and coalesce(paid.customers, 0) = 0))
    and (p_show <> 'watched' or exists (select 1 from company_watchers a where a.company_id = k.id and a.user_id = auth.uid()))
  order by coalesce(s.score, 0) desc, w.last_seen desc, k.id
  -- A page to look at, and not a way to copy the whole list out.
  offset least(greatest(coalesce(p_offset, 0), 0), 950) limit least(greatest(coalesce(p_limit, 50), 1), 50);
end;
$fn$;

create or replace function public.company_profile(p_ws uuid, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  k record;
  f company_profiles%rowtype;
  ids uuid[];
begin
  if not coalesce(is_member(p_ws), false) then return null; end if;
  select * into k from site_companies c where c.id = p_id and c.workspace_id = p_ws;
  if not found then return null; end if;
  select * into f from company_profiles x where x.domain = k.domain;
  select coalesce(array_agg(v.id order by v.first_seen, v.id), '{}') into ids from site_visitors v where v.company_id = p_id;
  return jsonb_build_object(
    'id', k.id, 'domain', k.domain, 'name', f.name, 'industry', f.industry, 'size', f.size, 'city', f.city, 'country', f.country,
    'watched', exists (select 1 from company_watchers a where a.company_id = k.id and a.user_id = auth.uid()),
    'first_seen', (select min(v.first_seen) from site_visitors v where v.id = any (ids)),
    'last_seen', (select max(v.last_seen) from site_visitors v where v.id = any (ids)),
    'visits', (select coalesce(sum(v.sessions), 0) from site_visitors v where v.id = any (ids)),
    'pageviews', (select coalesce(sum(v.pageviews), 0) from site_visitors v where v.id = any (ids)),
    'source', (select v.first_source from site_visitors v where v.id = ids[1]),
    'channel', (select v.first_channel from site_visitors v where v.id = ids[1]),
    'reasons', (select coalesce(jsonb_agg(jsonb_build_object('rule', x.rule, 'times', x.times, 'points', x.points) order by x.points desc, x.rule), '[]') from company_points(p_ws, p_id) x where x.points > 0),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('path', x.path, 'views', x.n, 'last_seen', x.at) order by x.n desc, x.at desc, x.path), '[]')
      from (select e.path, count(*) as n, max(e.at) as at from site_events e where e.visitor_id = any (ids) and e.kind = 'pageview' group by e.path order by 2 desc, 3 desc, 1 limit 20) x),
    'people_count', (select count(distinct coalesce(v.person_id, v.id)) from site_visitors v where v.id = any (ids)),
    'people', (select coalesce(jsonb_agg(to_jsonb(x) order by x.last_seen desc, x.id), '[]') from (
      select coalesce(v.person_id, v.id) as id, bool_or(v.person_id is not null) as person, min(p.name) as name, min(p.email) as email, min(p.user_id) as user_id,
             (array_agg(v.first_source order by v.first_seen, v.id))[1] as source, sum(v.sessions) as sessions, sum(v.pageviews) as pageviews, max(v.last_seen) as last_seen
      from site_visitors v left join site_people p on p.id = v.person_id where v.id = any (ids) group by coalesce(v.person_id, v.id) order by max(v.last_seen) desc limit 50) x),
    'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', s.name, 'email', s.email, 'mrr', coalesce(d.mrr, 0)) order by c.customer_id), '[]')
      from site_customers c left join stripe_customers s on s.source_id = c.source_id and s.id = c.customer_id
      left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
      where c.workspace_id = p_ws and c.visitor_id = any (ids)));
end;
$fn$;

create or replace function public.set_companies(p_ws uuid, p_on boolean, p_europe boolean) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  if not is_admin(p_ws) then raise exception 'Not allowed'; end if;
  if p_on and not plan_names(p_ws) then raise exception 'Your plan doesn''t include Companies'; end if;
  update workspaces set companies_on = coalesce(p_on, false), companies_europe = coalesce(p_on, false) and coalesce(p_europe, false) where id = p_ws;
end;
$fn$;

create or replace function public.watch_company(p_ws uuid, p_id uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  if not is_member(p_ws) or not exists (select 1 from site_companies where id = p_id and workspace_id = p_ws) then raise exception 'Not allowed'; end if;
  if p_on then insert into company_watchers (company_id, user_id) values (p_id, auth.uid()) on conflict (company_id, user_id) do nothing;
  else delete from company_watchers where company_id = p_id and user_id = auth.uid();
  end if;
end;
$fn$;

create or replace function public.delete_company(p_ws uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  if not is_admin(p_ws) then raise exception 'Not allowed'; end if;
  delete from site_companies where id = p_id and workspace_id = p_ws; -- its visitors stay, without a company
end;
$fn$;

-- Visitors, with their company ---------------------------------------------------

/* The company behind each row of visitor_list, by the row's id. */
create or replace function public.visitor_companies(p_ws uuid, p_ids uuid[]) returns table (id uuid, company text)
language sql stable security definer set search_path = public as $fn$
  select distinct on (x.id) x.id, coalesce(f.name, k.domain) from (
    select v.person_id as id, v.company_id, v.last_seen from site_visitors v where v.person_id = any (p_ids[1:200]) and v.workspace_id = p_ws
    union all
    select v.id, v.company_id, v.last_seen from site_visitors v where v.id = any (p_ids[1:200]) and v.workspace_id = p_ws
  ) x join site_companies k on k.id = x.company_id left join company_profiles f on f.domain = k.domain
  where is_member(p_ws) order by x.id, x.last_seen desc;
$fn$;

/* As in 013, plus their company. */
create or replace function public.visitor_profile(p_ws uuid, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $fn$
declare
  v_person uuid;
  v_ids uuid[];
begin
  if not coalesce(is_member(p_ws), false) then return null; end if;
  select coalesce((select p.id from site_people p where p.id = p_id and p.workspace_id = p_ws),
                  (select v.person_id from site_visitors v where v.id = p_id and v.workspace_id = p_ws)) into v_person;
  select array_agg(v.id order by v.first_seen, v.id) into v_ids from site_visitors v
  where v.workspace_id = p_ws and (v.person_id = v_person or (v_person is null and v.id = p_id));
  if v_ids is null then return null; end if;
  return (
    select jsonb_build_object(
      'id', coalesce(v_person, p_id),
      'person', (select jsonb_build_object('user_id', p.user_id, 'email', p.email, 'name', p.name, 'traits', p.traits, 'first_seen', p.first_seen) from site_people p where p.id = v_person),
      'domain', (select s.domain from sites s where s.id = f.site_id),
      'company', (select jsonb_build_object('id', sk.id, 'domain', sk.domain, 'name', cp.name, 'industry', cp.industry, 'size', cp.size) from site_visitors x join site_companies sk on sk.id = x.company_id
        left join company_profiles cp on cp.domain = sk.domain where x.id = any (v_ids) order by x.last_seen desc, x.id limit 1),
      'first_seen', f.first_seen, 'channel', f.first_channel, 'source', f.first_source, 'medium', f.first_medium, 'campaign', f.first_campaign, 'landing', f.first_landing,
      'last', (select jsonb_build_object('seen', l.last_seen, 'channel', l.last_channel, 'source', l.last_source) from site_visitors l where l.id = any (v_ids) order by l.last_seen desc, l.id limit 1),
      'sessions', (select sum(v.sessions) from site_visitors v where v.id = any (v_ids)),
      'pageviews', (select sum(v.pageviews) from site_visitors v where v.id = any (v_ids)),
      'browsers', (select jsonb_agg(jsonb_build_object('id', v.id, 'device', v.device, 'browser', v.browser, 'os', v.os, 'country', v.country, 'last_seen', v.last_seen) order by v.last_seen desc, v.id) from site_visitors v where v.id = any (v_ids)),
      'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', k.name, 'email', k.email, 'method', c.method, 'attributed', c.attributed, 'mrr', coalesce(d.mrr, 0),
          'canceled', coalesce(d.mrr, 0) = 0 and exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')) order by c.customer_id), '[]')
        from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
        left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
        where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids))))
    from site_visitors f where f.id = v_ids[1]);
end;
$fn$;

revoke all on function public.this_month() from public, anon, authenticated;
revoke all on function public.in_europe(text) from public, anon, authenticated;
revoke all on function public.plan_state(uuid) from public, anon, authenticated;
revoke all on function public.plan_names(uuid) from public, anon, authenticated;
revoke all on function public.start_trial(uuid, int, int) from public, anon, authenticated;
revoke all on function public.plan_usage(uuid) from public, anon, authenticated;
revoke all on function public.billing_customer(uuid, text) from public, anon, authenticated;
revoke all on function public.save_subscription(text, timestamptz, jsonb) from public, anon, authenticated;
revoke all on function public.due_plan_emails() from public, anon, authenticated;
revoke all on function public.take_company(text, uuid, text) from public, anon, authenticated;
revoke all on function public.answer_company(text, text) from public, anon, authenticated;
revoke all on function public.companies_to_profile(int) from public, anon, authenticated;
revoke all on function public.save_profiles(jsonb) from public, anon, authenticated;
revoke all on function public.company_came(uuid) from public, anon, authenticated;
revoke all on function public.company_points(uuid, uuid) from public, anon, authenticated;
revoke all on function public.collect(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.prune_visits(int) from public, anon, authenticated;
revoke all on function public.company_list(uuid, text, text, int, int) from public, anon;
revoke all on function public.company_profile(uuid, uuid) from public, anon;
revoke all on function public.set_companies(uuid, boolean, boolean) from public, anon;
revoke all on function public.watch_company(uuid, uuid, boolean) from public, anon;
revoke all on function public.delete_company(uuid, uuid) from public, anon;
revoke all on function public.delete_workspace(uuid) from public, anon;
revoke all on function public.visitor_companies(uuid, uuid[]) from public, anon;
revoke all on function public.visitor_profile(uuid, uuid) from public, anon;
grant execute on function public.this_month() to service_role;
grant execute on function public.in_europe(text) to service_role;
grant execute on function public.plan_state(uuid) to service_role;
grant execute on function public.plan_names(uuid) to service_role;
grant execute on function public.start_trial(uuid, int, int) to service_role;
grant execute on function public.plan_usage(uuid) to service_role;
grant execute on function public.billing_customer(uuid, text) to service_role;
grant execute on function public.save_subscription(text, timestamptz, jsonb) to service_role;
grant execute on function public.due_plan_emails() to service_role;
grant execute on function public.take_company(text, uuid, text) to service_role;
grant execute on function public.answer_company(text, text) to service_role;
grant execute on function public.companies_to_profile(int) to service_role;
grant execute on function public.save_profiles(jsonb) to service_role;
grant execute on function public.company_came(uuid) to service_role;
grant execute on function public.company_points(uuid, uuid) to service_role;
grant execute on function public.collect(text, text, text, jsonb) to service_role;
grant execute on function public.prune_visits(int) to service_role;
grant execute on function public.company_list(uuid, text, text, int, int) to authenticated, service_role;
grant execute on function public.company_profile(uuid, uuid) to authenticated, service_role;
grant execute on function public.set_companies(uuid, boolean, boolean) to authenticated, service_role;
grant execute on function public.watch_company(uuid, uuid, boolean) to authenticated, service_role;
grant execute on function public.delete_company(uuid, uuid) to authenticated, service_role;
grant execute on function public.delete_workspace(uuid) to authenticated, service_role;
grant execute on function public.visitor_companies(uuid, uuid[]) to authenticated, service_role;
grant execute on function public.visitor_profile(uuid, uuid) to authenticated, service_role;
