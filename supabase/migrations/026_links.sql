-- PulseARR migration 026: visitors' language and the links that lead off the website (docs/analytics-plan.md, release 1).
--
--   site_visitors.language   two or three letters, from what the browser asks pages for. Null until the server takes it.
--   sites.has_languages      whether a visitor's language was ever kept, so the screens offer it only then
--   site_events.kind 'link'  a click on a link to another website: its host and path are in props.to
--   collect()                also takes both. A link never counts toward a plan's events.
--   breakdown(), explore(), the filters and visitor_profile() also know the language
--   links(p_ws, p_from, p_to, p_site, p_filters) returns jsonb
--     {total, rows}: every link with its clicks, the visitors who used it and the new MRR of those who did before they
--     paid, most visitors first (the first 200, and any that brought MRR). As in pages(), that column is never added up.

alter table public.site_visitors add column if not exists language text;
do $do$ begin
  if not exists (select 1 from pg_constraint where conname = 'site_visitors_language' and conrelid = 'public.site_visitors'::regclass) then
    alter table public.site_visitors add constraint site_visitors_language check (language ~ '^[a-z]{2,3}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'site_events_kind_check' and conrelid = 'public.site_events'::regclass and pg_get_constraintdef(oid) like '%link%') then
    alter table public.site_events drop constraint if exists site_events_kind_check;
    alter table public.site_events add constraint site_events_kind_check check (kind in ('pageview', 'goal', 'identify', 'link'));
  end if;
end $do$;
alter table public.sites add column if not exists has_languages boolean not null default false;
create index if not exists site_events_links on public.site_events (workspace_id, at) where kind = 'link';

create or replace function public.visitor_filters(p jsonb) returns jsonb
language plpgsql immutable set search_path = public as $fn$
begin
  if p is null or p = 'null' then return '{}'; end if;
  if jsonb_typeof(p) <> 'object' or exists (
    select 1 from jsonb_each(p) e
    where e.key not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os', 'language') or jsonb_typeof(e.value) not in ('string', 'null')
  ) then raise exception 'Unknown filter'; end if;
  return p;
end;
$fn$;

create or replace function public.visitor_fits(v public.site_visitors, f jsonb) returns boolean
language sql immutable as $fn$
  select (not f ? 'channel' or v.first_channel is not distinct from f ->> 'channel')
     and (not f ? 'source' or v.first_source is not distinct from f ->> 'source')
     and (not f ? 'campaign' or v.first_campaign is not distinct from f ->> 'campaign')
     and (not f ? 'landing' or v.first_landing is not distinct from f ->> 'landing')
     and (not f ? 'country' or v.country is not distinct from f ->> 'country')
     and (not f ? 'device' or v.device is not distinct from f ->> 'device')
     and (not f ? 'browser' or v.browser is not distinct from f ->> 'browser')
     and (not f ? 'os' or v.os is not distinct from f ->> 'os')
     and (not f ? 'language' or v.language is not distinct from f ->> 'language')
$fn$;

-- Collecting (016, plus language and links) --------------------------------------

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
  select x.id, x.workspace_id, x.domain, x.last_event_at, x.has_languages, w.companies_on, w.companies_europe,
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
                             last_channel, last_source, last_campaign, device, browser, os, country, language)
  values (s.id, s.workspace_id, v_vid, coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'medium', t ->> 'campaign',
          coalesce(t ->> 'landing', p_event ->> 'path'), coalesce(t ->> 'channel', 'Direct'), coalesce(t ->> 'source', 'Direct'), t ->> 'campaign',
          p_event ->> 'device', p_event ->> 'browser', p_event ->> 'os', p_event ->> 'country', p_event ->> 'language')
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
    counted := v_kind <> 'link'; -- the script sends these by itself, so they never use up a plan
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
      country = coalesce(p_event ->> 'country', country), language = coalesce(p_event ->> 'language', language)
    where id = v.id;
    if v.person_id is not null then update site_people set last_seen = now() where id = v.person_id; end if;
  end if;

  if relink then perform link_visitor(v.id); end if;
  if new_visit and v.company_id is not null then perform company_came(v.company_id); end if;
  if s.last_event_at is null or s.last_event_at < now() - interval '1 minute' or (not s.has_languages and p_event ? 'language') then
    -- Skipped when another event is writing it: it's only "last seen a minute ago".
    update sites set last_event_at = now(), has_languages = has_languages or p_event ? 'language' where id = (select id from sites where id = s.id for no key update skip locked);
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

-- Reading (013, 020 and 016, plus language) --------------------------------------

create or replace function public.breakdown(p_ws uuid, p_by text, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null)
returns table (label text, known boolean, visitors bigint, customers bigint, new_mrr bigint)
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  f jsonb := visitor_filters(p_filters);
  every boolean := p_site is null and visitor_filters(p_filters) = '{}';
  -- As in channel_report: days that old are gone, so a count would be too low.
  gone boolean := p_from < (now() at time zone 'utc' - interval '13 months')::date
    and exists (select 1 from sites s where s.workspace_id = p_ws and (p_site is null or s.id = p_site) and s.created_at < now() - interval '13 months');
begin
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os', 'language') then raise exception 'Pick what to break down by'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  return query
  with who as (
    select v.id, case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign when 'landing' then v.first_landing
                           when 'country' then v.country when 'device' then v.device when 'browser' then v.browser when 'os' then v.os else v.language end as l
    from site_visitors v where v.workspace_id = p_ws and (p_site is null or v.site_id = p_site) and (f = '{}' or visitor_fits(v, f))
  ),
  seen as (
    select w.l, count(*) as n from who w
    join (select distinct x.visitor_id from site_visitor_days x where x.workspace_id = p_ws and x.day between p_from and p_to) came on came.visitor_id = w.id
    group by w.l
  ),
  paid as (
    select w.l, w.id is not null as ok, count(*) as n, sum(m.amount)::bigint as amount
    from mrr_movements m
    left join site_customers c on c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed
    left join who w on w.id = c.visitor_id
    where m.workspace_id = p_ws and m.kind = 'new' and m.day between p_from and p_to and (every or w.id is not null)
    group by 1, 2
  ),
  parts as (
    select s.l, true as ok, s.n as a, 0::bigint as b, 0::bigint as c from seen s
    union all select p.l, p.ok, 0, p.n, p.amount from paid p
  )
  select q.l, q.ok, case when not gone then sum(q.a)::bigint end, sum(q.b)::bigint, sum(q.c)::bigint
  from parts q group by q.l, q.ok
  order by q.ok desc, sum(q.c) desc, sum(q.a) desc, q.l nulls last;
end;
$fn$;

create or replace function public.explore(p_ws uuid, p_by text, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null)
returns table (label text, known boolean, visitors bigint, people bigint, customers bigint, new_mrr bigint,
               before_visitors bigint, before_people bigint, before_customers bigint, before_new_mrr bigint,
               tracked_customers bigint, tracked_mrr bigint)
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  f jsonb := visitor_filters(p_filters);
  every boolean := p_site is null and visitor_filters(p_filters) = '{}';
  before_from date := p_from - (p_to - p_from + 1);
  kept_from date := (now() at time zone 'utc' - interval '13 months')::date;
  old_site boolean := exists (select 1 from sites s where s.workspace_id = p_ws and (p_site is null or s.id = p_site) and s.created_at < now() - interval '13 months');
  -- Days that old are gone, so a count would be too low (as in breakdown).
  gone boolean := p_from < kept_from and old_site;
  before_counted boolean;
  since date;
begin
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os', 'language') then raise exception 'Pick what to break down by'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  if p_to - p_from > 5000 then raise exception 'Pick a shorter range'; end if;
  since := (select min(x.day) from site_visitor_days x where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site));
  before_counted := coalesce(since <= before_from, false)
    and not (before_from < kept_from and old_site);
  return query
  with who as materialized (
    select v.id, case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign when 'landing' then v.first_landing
                           when 'country' then v.country when 'device' then v.device when 'browser' then v.browser when 'os' then v.os else v.language end as l
    from site_visitors v where v.workspace_id = p_ws and (p_site is null or v.site_id = p_site) and (f = '{}' or visitor_fits(v, f))
  ),
  came as (
    select x.visitor_id, bool_or(x.day >= p_from) as is_now, bool_or(x.day < p_from) as is_before
    from site_visitor_days x where x.workspace_id = p_ws and x.day between before_from and p_to group by 1
  ),
  seen as (
    select w.l, count(*) filter (where c.is_now) as n, count(*) filter (where c.is_before) as b from who w join came c on c.visitor_id = w.id group by 1
  ),
  named as (
    select w.l, count(*) filter (where p.first_seen >= p_from::timestamp at time zone 'utc') as n, count(*) filter (where p.first_seen < p_from::timestamp at time zone 'utc') as b
    from site_people p
    cross join lateral (select v.id from site_visitors v where v.person_id = p.id order by v.first_seen, v.id limit 1) o
    join who w on w.id = o.id
    where p.workspace_id = p_ws and p.first_seen >= before_from::timestamp at time zone 'utc' and p.first_seen < (p_to + 1)::timestamp at time zone 'utc'
    group by 1
  ),
  paid as (
    select w.l, w.id is not null as ok, count(*) filter (where m.day >= p_from) as n, coalesce(sum(m.amount) filter (where m.day >= p_from), 0)::bigint as amount,
           count(*) filter (where m.day < p_from) as b, coalesce(sum(m.amount) filter (where m.day < p_from), 0)::bigint as before_amount,
           count(*) filter (where m.day >= greatest(p_from, since)) as t, coalesce(sum(m.amount) filter (where m.day >= greatest(p_from, since)), 0)::bigint as t_amount
    from mrr_movements m
    left join site_customers c on c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed
    left join who w on w.id = c.visitor_id
    where m.workspace_id = p_ws and m.kind = 'new' and m.day between before_from and p_to and (every or w.id is not null)
    group by 1, 2
  ),
  parts (l, ok, v, p, c, m, bv, bp, bc, bm, tc, tm) as (
    select s.l, true, s.n, 0::bigint, 0::bigint, 0::bigint, s.b, 0::bigint, 0::bigint, 0::bigint, 0::bigint, 0::bigint from seen s
    union all select s.l, true, 0, s.n, 0, 0, 0, s.b, 0, 0, 0, 0 from named s
    union all select s.l, s.ok, 0, 0, s.n, s.amount, 0, 0, s.b, s.before_amount, s.t, s.t_amount from paid s
  ),
  added as (
    select q.l, q.ok, sum(q.v)::bigint as v, sum(q.p)::bigint as p, sum(q.c)::bigint as c, sum(q.m)::bigint as m,
           sum(q.bv)::bigint as bv, sum(q.bp)::bigint as bp, sum(q.bc)::bigint as bc, sum(q.bm)::bigint as bm,
           sum(q.tc)::bigint as tc, sum(q.tm)::bigint as tm
    from parts q group by q.l, q.ok
  )
  select a.l, a.ok, case when not gone then a.v end, a.p, a.c, a.m,
         case when before_counted then a.bv end, case when before_counted then a.bp end, case when before_counted then a.bc end, case when before_counted then a.bm end,
         a.tc, a.tm
  from added a
  -- Someone from before only doesn't get a row while nothing says so.
  where a.v + a.p + a.c > 0 or before_counted
  order by a.ok desc, a.m desc, a.v desc, a.l nulls last;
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
      'company', (select jsonb_build_object('id', sk.id, 'domain', sk.domain, 'name', cp.name, 'industry', cp.industry, 'size', cp.size) from site_visitors x join site_companies sk on sk.id = x.company_id
        left join company_profiles cp on cp.domain = sk.domain where x.id = any (v_ids) order by x.last_seen desc, x.id limit 1),
      'first_seen', f.first_seen, 'channel', f.first_channel, 'source', f.first_source, 'medium', f.first_medium, 'campaign', f.first_campaign, 'landing', f.first_landing,
      'last', (select jsonb_build_object('seen', l.last_seen, 'channel', l.last_channel, 'source', l.last_source) from site_visitors l where l.id = any (v_ids) order by l.last_seen desc, l.id limit 1),
      'sessions', (select sum(v.sessions) from site_visitors v where v.id = any (v_ids)),
      'pageviews', (select sum(v.pageviews) from site_visitors v where v.id = any (v_ids)),
      'browsers', (select jsonb_agg(jsonb_build_object('id', v.id, 'device', v.device, 'browser', v.browser, 'os', v.os, 'country', v.country, 'language', v.language, 'last_seen', v.last_seen) order by v.last_seen desc, v.id) from site_visitors v where v.id = any (v_ids)),
      'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', k.name, 'email', k.email, 'method', c.method, 'attributed', c.attributed, 'mrr', coalesce(d.mrr, 0),
          'canceled', coalesce(d.mrr, 0) = 0 and exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')) order by c.customer_id), '[]')
        from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
        left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
        where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids))))
    from site_visitors f where f.id = v_ids[1]);
end;
$fn$;

create or replace function public.links(p_ws uuid, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  f jsonb := visitor_filters(p_filters);
begin
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return null; end if;
  if p_from < (now() at time zone 'utc')::date - 90 then raise exception 'Links go back 90 days'; end if;
  return (
    with clicked as (
      select e.props ->> 'to' as dest, count(*) as clicks, count(distinct e.visitor_id) as visitors
      from site_events e
      where e.workspace_id = p_ws and e.kind = 'link' and e.at >= p_from::timestamp at time zone 'utc' and e.at < (p_to + 1)::timestamp at time zone 'utc'
        and (p_site is null or e.site_id = p_site)
        and (f = '{}' or e.visitor_id in (select v.id from site_visitors v where v.workspace_id = p_ws and visitor_fits(v, f)))
      group by 1
    ),
    -- On any of the customer's browsers, as page_buyers() does.
    paid as (
      select h.dest, count(*) as customers, sum(h.amount) as new_mrr from (
        select distinct e.props ->> 'to' as dest, m.id, m.amount
        from mrr_movements m
        join site_customers c on c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed
        join site_visitors v on v.id = c.visitor_id
        join site_visitors b on b.id = v.id or b.person_id = v.person_id
        join site_events e on e.visitor_id = b.id and e.kind = 'link' and e.at <= m.at
        where m.workspace_id = p_ws and m.kind = 'new' and m.day between p_from and p_to
          and (p_site is null or v.site_id = p_site) and (f = '{}' or visitor_fits(v, f))) h
      group by 1
    ),
    listed as (
      select coalesce(k.dest, p.dest) as dest, coalesce(k.visitors, 0) as visitors, coalesce(k.clicks, 0) as clicks, coalesce(p.customers, 0) as customers, coalesce(p.new_mrr, 0) as new_mrr,
             row_number() over (order by coalesce(k.visitors, 0) desc, coalesce(k.clicks, 0) desc, coalesce(k.dest, p.dest)) as n
      from clicked k full join paid p on p.dest = k.dest
    )
    select jsonb_build_object('total', (select count(*) from listed),
      'rows', coalesce((select jsonb_agg(jsonb_build_object('to', l.dest, 'visitors', l.visitors, 'clicks', l.clicks, 'customers', l.customers, 'new_mrr', l.new_mrr) order by l.n)
        from listed l where l.n <= 200 or l.customers > 0), '[]'::jsonb)));
end;
$fn$;
revoke all on function public.links(uuid, date, date, uuid, jsonb) from public, anon;
grant execute on function public.links(uuid, date, date, uuid, jsonb) to authenticated, service_role;
