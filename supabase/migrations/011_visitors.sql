-- PulseARR migration 011: visitor identification and revenue by channel (docs/m7-visitors.md).
-- A small script on the customer's own website (public/js/pulse.js) posts to /api/collect, which calls collect().
-- The server (service_role) writes every table here; signed-in members read their workspace's rows, and nobody else
-- reads or writes anything. Deleting a site deletes everything it collected (on delete cascade).
--
--   sites            one per website: its public key ('pa_...', it sits in the page, so it's no secret) and domain.
--                    limited_at: when it last went over the 50,000 events a day it may send. Settings shows it, since
--                    the events after that weren't counted.
--   site_people      one per signed-in person the site named with pulsearr("identify"): (site_id, user_id).
--   site_visitors    one per browser (vid is the script's cookie). first_* is where its first visit came from and never
--                    changes; last_* is the latest visit that came from somewhere (a direct visit doesn't replace it).
--   site_events      page views, goals and identifies. (site_id, eid) is unique, so an event sent twice counts once.
--                    `source` is set on the first event of each visit. Paths only: query strings are never stored.
--   site_customers   which visitor a Stripe customer was. `attributed` is false when that customer existed before the
--                    visitor was first seen: we know who they are, but their revenue isn't credited to that visit.
--
--   create_site(p_ws, p_domain) returns uuid       owners and admins
--   delete_site(p_site)                            owners and admins
--   delete_visitor(p_ws, p_id)                     owners and admins: a visitor, or a person with all their visitors
--   collect(p_key, p_host, p_ip_hash, p_event)     server only: one event. 'ok', 'duplicate', 'unknown' (no such site,
--                                                  or another website's address) or 'busy' (over the limits)
--   link_customer(p_source, p_customer)            server only: work out one customer's visitor from scratch
--   prune_visits(p_limit)                          server only: old anonymous rows, a batch at a time
--   channel_report(p_ws, p_by, p_from, p_to)       visitors, people, customers and MRR by first touch. Every customer
--                                                  is in exactly one row (known = false: no attributed visitor), so the
--                                                  MRR columns add up to the dashboard's. visitors is null when the
--                                                  range starts before the oldest visitors still kept (13 months).
--   visitor_list, visitor_profile, visitor_journey what the Visitors screens read
-- The read functions check is_member once instead of once per row.

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  key text not null unique default 'pa_' || replace(gen_random_uuid()::text, '-', '') check (key ~ '^pa_[0-9a-f]{32}$'),
  domain text not null check (char_length(domain) <= 253 and domain ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$'),
  last_event_at timestamptz,
  limited_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, domain),
  unique (id, workspace_id)
);

create table if not exists public.site_people (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null,
  workspace_id uuid not null,
  user_id text not null check (char_length(user_id) between 1 and 255),
  email text check (char_length(email) <= 254),
  name text check (char_length(name) <= 200),
  traits jsonb not null default '{}',
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (site_id, user_id),
  foreign key (site_id, workspace_id) references public.sites (id, workspace_id) on delete cascade
);
create index if not exists site_people_recent on public.site_people (workspace_id, last_seen desc, id desc);
create index if not exists site_people_first on public.site_people (workspace_id, first_seen);
create index if not exists site_people_email on public.site_people (workspace_id, lower(email));

create table if not exists public.site_visitors (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null,
  workspace_id uuid not null,
  vid uuid not null,
  person_id uuid references public.site_people (id) on delete cascade,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  sessions int not null default 0,
  pageviews int not null default 0,
  first_channel text not null,
  first_source text not null,
  first_medium text,
  first_campaign text,
  first_landing text not null,
  last_channel text not null,
  last_source text not null,
  last_campaign text,
  device text,
  browser text,
  os text,
  unique (site_id, vid),
  foreign key (site_id, workspace_id) references public.sites (id, workspace_id) on delete cascade
);
create index if not exists site_visitors_first on public.site_visitors (workspace_id, first_seen);
create index if not exists site_visitors_person on public.site_visitors (person_id, first_seen) where person_id is not null;
create index if not exists site_visitors_anonymous on public.site_visitors (workspace_id, last_seen desc, id desc) where person_id is null;

create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  site_id uuid not null,
  workspace_id uuid not null,
  visitor_id uuid not null references public.site_visitors (id) on delete cascade,
  eid uuid not null,
  sid uuid not null,
  at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'goal', 'identify')),
  name text check (char_length(name) <= 64),
  path text not null check (char_length(path) <= 500),
  source text,
  props jsonb not null default '{}',
  unique (site_id, eid),
  foreign key (site_id, workspace_id) references public.sites (id, workspace_id) on delete cascade
);
create index if not exists site_events_visitor on public.site_events (visitor_id, at desc);
create index if not exists site_events_visit on public.site_events (visitor_id, sid);
create index if not exists site_events_at on public.site_events (at);

create table if not exists public.site_customers (
  source_id uuid not null,
  customer_id text not null,
  workspace_id uuid not null,
  visitor_id uuid not null references public.site_visitors (id) on delete cascade,
  person_id uuid references public.site_people (id) on delete cascade,
  method text not null check (method in ('checkout', 'email')),
  attributed boolean not null,
  updated_at timestamptz not null default now(),
  primary key (source_id, customer_id),
  foreign key (source_id, workspace_id) references public.sources (id, workspace_id) on delete cascade
);
create index if not exists site_customers_workspace on public.site_customers (workspace_id);
create index if not exists site_customers_visitor on public.site_customers (visitor_id);
create index if not exists site_customers_person on public.site_customers (person_id) where person_id is not null;

-- Finding the Stripe customer for a person or a checkout.
create index if not exists stripe_customers_email on public.stripe_customers (workspace_id, lower(email));
create index if not exists stripe_customers_visitor on public.stripe_customers (workspace_id, (raw #>> '{metadata,pulsearr_visitor_id}'))
  where raw #>> '{metadata,pulsearr_visitor_id}' is not null;
create index if not exists stripe_subscriptions_visitor on public.stripe_subscriptions (workspace_id, (raw #>> '{metadata,pulsearr_visitor_id}'))
  where raw #>> '{metadata,pulsearr_visitor_id}' is not null;

-- Row level security -----------------------------------------------------------

alter table public.sites enable row level security;
alter table public.site_people enable row level security;
alter table public.site_visitors enable row level security;
alter table public.site_events enable row level security;
alter table public.site_customers enable row level security;

drop policy if exists "members read" on public.sites;
create policy "members read" on public.sites for select to authenticated using (is_member(workspace_id));
drop policy if exists "members read" on public.site_people;
create policy "members read" on public.site_people for select to authenticated using (is_member(workspace_id));
drop policy if exists "members read" on public.site_visitors;
create policy "members read" on public.site_visitors for select to authenticated using (is_member(workspace_id));
drop policy if exists "members read" on public.site_events;
create policy "members read" on public.site_events for select to authenticated using (is_member(workspace_id));
drop policy if exists "members read" on public.site_customers;
create policy "members read" on public.site_customers for select to authenticated using (is_member(workspace_id));

revoke all on public.sites, public.site_people, public.site_visitors, public.site_events, public.site_customers from public, anon, authenticated;
revoke all on sequence public.site_events_id_seq from public, anon, authenticated;
grant select on public.sites, public.site_people, public.site_visitors, public.site_events, public.site_customers to authenticated;
grant all on public.sites, public.site_people, public.site_visitors, public.site_events, public.site_customers to service_role;
grant usage, select on sequence public.site_events_id_seq to service_role;

-- Sites ------------------------------------------------------------------------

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
  if (select count(*) from sites where workspace_id = p_ws) >= 20 then raise exception 'A workspace can have 20 websites'; end if;
  insert into sites (workspace_id, domain, created_by) values (p_ws, d, auth.uid()) returning id into v_id;
  return v_id;
end;
$fn$;

create or replace function public.delete_site(p_site uuid) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  ws uuid;
begin
  select workspace_id into ws from sites where id = p_site;
  if ws is null then return; end if; -- already gone
  if not is_admin(ws) then raise exception 'Not allowed'; end if;
  delete from sites where id = p_site;
end;
$fn$;

create or replace function public.delete_visitor(p_ws uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  v_person uuid;
begin
  if not is_admin(p_ws) then raise exception 'Not allowed'; end if;
  select coalesce((select id from site_people where id = p_id and workspace_id = p_ws),
                  (select person_id from site_visitors where id = p_id and workspace_id = p_ws)) into v_person;
  if v_person is not null then delete from site_people where id = v_person and workspace_id = p_ws; -- their visitors and events go too
  else delete from site_visitors where id = p_id and workspace_id = p_ws;
  end if;
end;
$fn$;

-- Matching ---------------------------------------------------------------------

create or replace function public.link_customer(p_source uuid, p_customer text) returns boolean
language plpgsql security definer set search_path = public as $fn$
declare
  c record;
  vids uuid[];
  hit record;
  first_v record;
begin
  select x.workspace_id, lower(x.email) as email, x.created, x.deleted, x.raw #>> '{metadata,pulsearr_visitor_id}' as vid
    into c from stripe_customers x where x.source_id = p_source and x.id = p_customer;
  -- A customer deleted in Stripe comes back without its email: what we knew about it stays.
  if not found or c.deleted then return false; end if;
  if not exists (select 1 from sites where workspace_id = c.workspace_id) then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('site_customer:' || p_source::text || ':' || p_customer, 0));

  select array_agg(t.vid::uuid) into vids from (
    select c.vid as vid
    union
    select s.raw #>> '{metadata,pulsearr_visitor_id}' from stripe_subscriptions s where s.source_id = p_source and s.customer_id = p_customer
  ) t where t.vid ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

  -- The browser that checked out, else a person with the customer's email or id. Then that person's first browser.
  select h.* into hit from (
    select v.id, v.person_id, v.first_seen, 'checkout' as method, 1 as rank
    from site_visitors v join sites s on s.id = v.site_id
    where s.workspace_id = c.workspace_id and v.vid = any (vids)
    union all
    select v.id, v.person_id, v.first_seen, 'email', 2
    from site_people p join site_visitors v on v.person_id = p.id
    where p.workspace_id = c.workspace_id and lower(p.email) = c.email
    union all
    select v.id, v.person_id, v.first_seen, 'email', 2
    from sites s join site_people p on p.site_id = s.id and p.user_id = p_customer join site_visitors v on v.person_id = p.id
    where s.workspace_id = c.workspace_id
  ) h order by h.rank, h.first_seen, h.id limit 1;
  if not found then
    delete from site_customers where source_id = p_source and customer_id = p_customer;
    return false;
  end if;
  select v.id, v.first_seen into first_v from site_visitors v
  where v.id = hit.id or (hit.person_id is not null and v.person_id = hit.person_id)
  order by v.first_seen, v.id limit 1;

  insert into site_customers as sc (source_id, customer_id, workspace_id, visitor_id, person_id, method, attributed)
  values (p_source, p_customer, c.workspace_id, first_v.id, hit.person_id, hit.method,
          -- 5 minutes for a first page view that arrived late.
          coalesce(first_v.first_seen <= c.created + interval '5 minutes', false))
  on conflict (source_id, customer_id) do update
    set visitor_id = excluded.visitor_id, person_id = excluded.person_id, method = excluded.method, attributed = excluded.attributed, updated_at = now()
    where (sc.visitor_id, sc.person_id, sc.method, sc.attributed) is distinct from (excluded.visitor_id, excluded.person_id, excluded.method, excluded.attributed);
  return true;
end;
$fn$;

/* Every customer one visitor could be: by its cookie id in Stripe metadata, or its person's email or user id. */
create or replace function public.link_visitor(p_visitor uuid) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  v record;
  c record;
begin
  select x.workspace_id, x.vid::text as vid, lower(p.email) as email, p.user_id into v
  from site_visitors x left join site_people p on p.id = x.person_id where x.id = p_visitor;
  if not found then return; end if;
  for c in
    select source_id, id from stripe_customers where workspace_id = v.workspace_id and lower(email) = v.email
    union
    select source_id, id from stripe_customers where workspace_id = v.workspace_id and raw #>> '{metadata,pulsearr_visitor_id}' = v.vid
    union
    select source_id, customer_id from stripe_subscriptions where workspace_id = v.workspace_id and raw #>> '{metadata,pulsearr_visitor_id}' = v.vid
    union
    select s.id, v.user_id from sources s where s.workspace_id = v.workspace_id and v.user_id like 'cus\_%'
    order by 1, 2 -- always the same order, so two at once can't wait on each other
  loop
    perform link_customer(c.source_id, c.id);
  end loop;
end;
$fn$;

-- Collecting -------------------------------------------------------------------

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
  new_visit boolean;
  p record;
  relink boolean := false;
begin
  select id, workspace_id, domain, last_event_at into s from sites where key = p_key;
  if not found then return 'unknown'; end if;
  -- Only the site itself and its subdomains.
  if p_host is distinct from s.domain and right(coalesce(p_host, ''), char_length(s.domain) + 1) <> '.' || s.domain then return 'unknown'; end if;
  if not take_rate('collect:' || p_ip_hash, 300, 60) then return 'busy'; end if;
  if not take_rate('collect-site:' || s.id::text, 50000, 86400) then
    update sites set limited_at = now() where id = s.id and (limited_at is null or limited_at < now() - interval '1 minute');
    return 'busy';
  end if;

  insert into site_visitors (site_id, workspace_id, vid, first_channel, first_source, first_medium, first_campaign, first_landing,
                             last_channel, last_source, last_campaign, device, browser, os)
  values (s.id, s.workspace_id, v_vid, coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'medium', t ->> 'campaign',
          coalesce(t ->> 'landing', p_event ->> 'path'), coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'campaign',
          p_event ->> 'device', p_event ->> 'browser', p_event ->> 'os')
  on conflict (site_id, vid) do nothing returning true into is_new;
  -- NO KEY UPDATE: a customer being linked to this visitor (a foreign key check) never waits on it.
  select * into v from site_visitors where site_id = s.id and vid = v_vid for no key update;
  if not found then return 'duplicate'; end if; -- deleted this moment
  relink := coalesce(is_new, false);

  if v_kind = 'identify' then
    if v_user is null then return 'unknown'; end if;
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
    update site_visitors set
      last_seen = now(),
      sessions = sessions + new_visit::int,
      pageviews = pageviews + (v_kind = 'pageview')::int,
      last_channel = case when new_visit and not v_direct then t ->> 'channel' else last_channel end,
      last_source = case when new_visit and not v_direct then t ->> 'source' else last_source end,
      last_campaign = case when new_visit and not v_direct then t ->> 'campaign' else last_campaign end,
      device = coalesce(p_event ->> 'device', device), browser = coalesce(p_event ->> 'browser', browser), os = coalesce(p_event ->> 'os', os)
    where id = v.id;
    if v.person_id is not null then update site_people set last_seen = now() where id = v.person_id; end if;
  end if;

  if relink then perform link_visitor(v.id); end if;
  if s.last_event_at is null or s.last_event_at < now() - interval '1 minute' then
    -- Skipped when another event is writing it: it's only "last seen a minute ago".
    update sites set last_event_at = now() where id = (select id from sites where id = s.id for no key update skip locked);
  end if;
  return 'ok';
end;
$fn$;

/* Every event after 13 months, anonymous visitors' events after 90 days, and anonymous visitors after 13 months, at most
   p_limit of each. Identified people and anyone linked to a customer stay, with where they first came from, until
   they're deleted. Returns how many rows went. */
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
  delete from site_visitors where id in (
    select v.id from site_visitors v
    where v.person_id is null and v.last_seen < now() - interval '13 months' and not exists (select 1 from site_customers c where c.visitor_id = v.id)
    limit lim);
  get diagnostics n = row_count;
  return total + n;
end;
$fn$;

-- Reading ----------------------------------------------------------------------

create or replace function public.channel_report(p_ws uuid, p_by text, p_from date, p_to date)
returns table (label text, known boolean, visitors bigint, people bigint, customers bigint, new_mrr bigint, churned_mrr bigint, mrr bigint)
language plpgsql stable security definer set search_path = public as $fn$
declare
  -- Visitors that old are gone (prune_visits), so a count would be too low. Better none than a wrong one.
  gone boolean := p_from < (now() - interval '13 months')::date and exists (select 1 from sites s where s.workspace_id = p_ws and s.created_at < now() - interval '13 months');
begin
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing') then raise exception 'Pick channel, source, campaign or landing'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  return query
  with touch as (
    select v.id, v.person_id, v.first_seen,
           case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign else v.first_landing end as l
    from site_visitors v where v.workspace_id = p_ws
  ),
  seen as (
    select t.l, count(*) as n from touch t
    where t.first_seen >= p_from::timestamp at time zone 'utc' and t.first_seen < (p_to + 1)::timestamp at time zone 'utc' group by t.l
  ),
  named as (
    select f.l, count(*) as n from site_people p
    cross join lateral (select t.l from touch t where t.person_id = p.id order by t.first_seen, t.id limit 1) f
    where p.workspace_id = p_ws and p.first_seen >= p_from::timestamp at time zone 'utc' and p.first_seen < (p_to + 1)::timestamp at time zone 'utc'
    group by f.l
  ),
  linked as (
    select c.source_id, c.customer_id, t.l from site_customers c join touch t on t.id = c.visitor_id where c.workspace_id = p_ws and c.attributed
  ),
  moved as (
    select k.l, k.customer_id is not null as ok,
           count(*) filter (where m.kind = 'new') as customers,
           coalesce(sum(m.amount) filter (where m.kind = 'new'), 0)::bigint as new_mrr,
           coalesce(-sum(m.amount) filter (where m.kind = 'churn'), 0)::bigint as churned
    from mrr_movements m left join linked k on k.source_id = m.source_id and k.customer_id = m.customer_id
    where m.workspace_id = p_ws and m.day between p_from and p_to and m.kind in ('new', 'churn') group by 1, 2
  ),
  live as (
    select k.l, k.customer_id is not null as ok, sum(d.mrr)::bigint as mrr
    from mrr_customer_days d left join linked k on k.source_id = d.source_id and k.customer_id = d.customer_id
    where d.workspace_id = p_ws and d.from_day <= p_to and (d.to_day is null or d.to_day > p_to) group by 1, 2
  ),
  parts as (
    select s.l, true as ok, s.n as a, 0::bigint as b, 0::bigint as c, 0::bigint as d, 0::bigint as e, 0::bigint as f from seen s
    union all select n.l, true, 0, n.n, 0, 0, 0, 0 from named n
    union all select m.l, m.ok, 0, 0, m.customers, m.new_mrr, m.churned, 0 from moved m
    union all select x.l, x.ok, 0, 0, 0, 0, 0, x.mrr from live x
  )
  select q.l, q.ok, case when not gone then sum(q.a)::bigint end, sum(q.b)::bigint, sum(q.c)::bigint, sum(q.d)::bigint, sum(q.e)::bigint, sum(q.f)::bigint
  from parts q group by q.l, q.ok
  having sum(q.a + q.b + q.c + q.d + q.e + q.f) > 0
  order by q.ok desc, sum(q.f) desc, sum(q.d) desc, sum(q.a) desc, q.l nulls last;
end;
$fn$;

/* One row per person (all their browsers together) and one per anonymous browser, latest first. Ask for the next page
   with the last row's last_seen and id. */
create or replace function public.visitor_list(p_ws uuid, p_show text default 'all', p_search text default null, p_before timestamptz default null,
  p_before_id uuid default null, p_limit int default 50)
returns table (id uuid, person boolean, name text, email text, user_id text, channel text, source text, landing text, first_seen timestamptz,
  last_seen timestamptz, sessions bigint, pageviews bigint, customers bigint, mrr bigint)
language plpgsql stable security definer set search_path = public as $fn$
declare
  lim int := least(greatest(coalesce(p_limit, 50), 1), 200);
  q text := nullif(trim(coalesce(p_search, '')), '');
begin
  if p_show is null or p_show not in ('all', 'identified', 'customers') then raise exception 'Pick all, identified or customers'; end if;
  if not coalesce(is_member(p_ws), false) then return; end if;
  if q is not null then q := '%' || replace(replace(replace(lower(q), '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  return query
  with page as (
    (select p.id as pid, null::uuid as vid, p.last_seen as at from site_people p
     where p.workspace_id = p_ws and (p_before is null or (p.last_seen, p.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
       and exists (select 1 from site_visitors v where v.person_id = p.id)
       and (q is null or lower(p.email) like q or lower(p.name) like q or lower(p.user_id) like q)
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.person_id = p.id))
     order by p.last_seen desc, p.id desc limit lim)
    union all
    (select null, v.id, v.last_seen from site_visitors v
     where v.workspace_id = p_ws and v.person_id is null and p_show <> 'identified' and q is null
       and (p_before is null or (v.last_seen, v.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.visitor_id = v.id))
     order by v.last_seen desc, v.id desc limit lim)
  )
  select coalesce(g.pid, g.vid), g.pid is not null, coalesce(p.name, sc.name), coalesce(p.email, sc.email), p.user_id, f.first_channel, f.first_source, f.first_landing, f.first_seen, g.at,
         tot.sessions, tot.pageviews, sc.cnt, sc.mrr
  from page g
  left join site_people p on p.id = g.pid
  cross join lateral (select v.* from site_visitors v where v.person_id = g.pid or v.id = g.vid order by v.first_seen, v.id limit 1) f
  cross join lateral (select sum(v.sessions)::bigint as sessions, sum(v.pageviews)::bigint as pageviews from site_visitors v where v.person_id = g.pid or v.id = g.vid) tot
  cross join lateral (
    select count(*) as cnt, min(k.name) as name, min(k.email) as email, coalesce(sum(d.mrr), 0)::bigint as mrr
    from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
    left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
    where c.workspace_id = p_ws and (c.person_id = g.pid or c.visitor_id = g.vid)
  ) sc
  order by g.at desc, coalesce(g.pid, g.vid) desc limit lim;
end;
$fn$;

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
      'first_seen', f.first_seen, 'channel', f.first_channel, 'source', f.first_source, 'medium', f.first_medium, 'campaign', f.first_campaign, 'landing', f.first_landing,
      'last', (select jsonb_build_object('seen', l.last_seen, 'channel', l.last_channel, 'source', l.last_source) from site_visitors l where l.id = any (v_ids) order by l.last_seen desc, l.id limit 1),
      'sessions', (select sum(v.sessions) from site_visitors v where v.id = any (v_ids)),
      'pageviews', (select sum(v.pageviews) from site_visitors v where v.id = any (v_ids)),
      'browsers', (select jsonb_agg(jsonb_build_object('id', v.id, 'device', v.device, 'browser', v.browser, 'os', v.os, 'last_seen', v.last_seen) order by v.last_seen desc, v.id) from site_visitors v where v.id = any (v_ids)),
      'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', k.name, 'email', k.email, 'method', c.method, 'attributed', c.attributed, 'mrr', coalesce(d.mrr, 0)) order by c.customer_id), '[]')
        from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
        left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
        where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids))))
    from site_visitors f where f.id = v_ids[1]);
end;
$fn$;

/* What they did, newest first: page views, goals and identifies, with their Stripe customer's feed items between them.
   p_before is included, so events sharing a moment are never skipped between pages; the screen drops the repeats. */
create or replace function public.visitor_journey(p_ws uuid, p_id uuid, p_before timestamptz default null, p_limit int default 100)
returns table (id text, at timestamptz, kind text, name text, path text, source text, props jsonb, amount bigint, currency text)
language plpgsql stable security definer set search_path = public as $fn$
declare
  v_person uuid;
  v_ids uuid[];
  lim int := least(greatest(coalesce(p_limit, 100), 1), 500);
begin
  if not coalesce(is_member(p_ws), false) then return; end if;
  select coalesce((select p.id from site_people p where p.id = p_id and p.workspace_id = p_ws),
                  (select v.person_id from site_visitors v where v.id = p_id and v.workspace_id = p_ws)) into v_person;
  select array_agg(v.id) into v_ids from site_visitors v
  where v.workspace_id = p_ws and (v.person_id = v_person or (v_person is null and v.id = p_id));
  return query
  select * from (
    (select 'e' || e.id::text as a, e.at as b, e.kind, e.name, e.path, e.source, e.props, null::bigint, null::text from site_events e
     where e.visitor_id = any (v_ids) and (p_before is null or e.at <= p_before) order by e.at desc, e.id desc limit lim)
    union all
    (select 'f' || f.id::text, f.at, f.kind, null, null, null, '{}'::jsonb, f.amount, f.currency from feed_items f
     join site_customers c on c.source_id = f.source_id and c.customer_id = f.customer_id
     where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids)) and (p_before is null or f.at <= p_before) order by f.at desc, f.id desc limit lim)
  ) j order by j.b desc, j.a desc limit lim;
end;
$fn$;

revoke all on function public.create_site(uuid, text) from public, anon;
revoke all on function public.delete_site(uuid) from public, anon;
revoke all on function public.delete_visitor(uuid, uuid) from public, anon;
revoke all on function public.link_customer(uuid, text) from public, anon, authenticated;
revoke all on function public.link_visitor(uuid) from public, anon, authenticated;
revoke all on function public.collect(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.prune_visits(int) from public, anon, authenticated;
revoke all on function public.channel_report(uuid, text, date, date) from public, anon;
revoke all on function public.visitor_list(uuid, text, text, timestamptz, uuid, int) from public, anon;
revoke all on function public.visitor_profile(uuid, uuid) from public, anon;
revoke all on function public.visitor_journey(uuid, uuid, timestamptz, int) from public, anon;
grant execute on function public.create_site(uuid, text) to authenticated, service_role;
grant execute on function public.delete_site(uuid) to authenticated, service_role;
grant execute on function public.delete_visitor(uuid, uuid) to authenticated, service_role;
grant execute on function public.link_customer(uuid, text) to service_role;
grant execute on function public.link_visitor(uuid) to service_role;
grant execute on function public.collect(text, text, text, jsonb) to service_role;
grant execute on function public.prune_visits(int) to service_role;
grant execute on function public.channel_report(uuid, text, date, date) to authenticated, service_role;
grant execute on function public.visitor_list(uuid, text, text, timestamptz, uuid, int) to authenticated, service_role;
grant execute on function public.visitor_profile(uuid, uuid) to authenticated, service_role;
grant execute on function public.visitor_journey(uuid, uuid, timestamptz, int) to authenticated, service_role;
