-- PulseARR migration 013: where visitors are and what they use, with money on every row (docs/m7-visitors.md section 9).
--
--   site_visitors.country     two letters, from the visitor's address when it arrives. The address itself is never kept.
--   collect()                 also takes the country, and leaves out visits from rented servers (bots) unless someone
--                             signed in there
--   breakdown(p_ws, p_by, p_from, p_to, p_site, p_filters)
--     one row per channel, source, campaign, landing, country, device, browser or os: visitors who came in the range,
--     and the customers and new MRR they brought. Every customer is in one row; `known` is false for the row of
--     customers no visit was seen for, which only shows with nothing picked. The rows add up to overview()'s numbers.
--   overview(..., p_filters)  the same numbers for the visitors that fit
--   visitor_profile           also says the country of each browser
--
-- Filters are an object such as {"country": "DE", "device": "Phone"}. They all have to fit. null picks the visitors
-- without one ({"campaign": null}).

alter table public.site_visitors add column if not exists country text check (country ~ '^[A-Z]{2}$');

/* The filters worth reading: known names, with text or null. Anything else is refused, so a typo never shows everyone. */
create or replace function public.visitor_filters(p jsonb) returns jsonb
language plpgsql immutable set search_path = public as $fn$
begin
  if p is null or p = 'null' then return '{}'; end if;
  if jsonb_typeof(p) <> 'object' or exists (
    select 1 from jsonb_each(p) e
    where e.key not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os') or jsonb_typeof(e.value) not in ('string', 'null')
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
$fn$;

-- Collecting (012, plus the country and rented servers) -------------------------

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
  -- A browser on a rented server is almost always a bot. Someone who signed in there is a person, so they and what they
  -- do afterwards count.
  if (p_event ->> 'hosting')::boolean and v_kind <> 'identify'
     and not exists (select 1 from site_visitors x where x.site_id = s.id and x.vid = v_vid and x.person_id is not null) then
    return 'skipped';
  end if;
  if not take_rate('collect:' || p_ip_hash, 300, 60) then return 'busy'; end if;
  if not take_rate('collect-site:' || s.id::text, 50000, 86400) then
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
  if s.last_event_at is null or s.last_event_at < now() - interval '1 minute' then
    -- Skipped when another event is writing it: it's only "last seen a minute ago".
    update sites set last_event_at = now() where id = (select id from sites where id = s.id for no key update skip locked);
  end if;
  return 'ok';
end;
$fn$;

-- Reading ----------------------------------------------------------------------
-- jit = off: Postgres took over a second to compile these for a year of visits, and a tenth of that to run them.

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
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os') then raise exception 'Pick what to break down by'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  return query
  with who as (
    select v.id, case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign when 'landing' then v.first_landing
                           when 'country' then v.country when 'device' then v.device when 'browser' then v.browser else v.os end as l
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

-- The new argument has a default, so calls from the version before keep working. The old one goes, or a call could mean
-- either.
drop function if exists public.overview(uuid, date, date, text, uuid);

create or replace function public.overview(p_ws uuid, p_from date, p_to date, p_interval text default 'day', p_site uuid default null, p_filters jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  before_from date := p_from - (p_to - p_from + 1);
  kept_from date := (now() at time zone 'utc' - interval '13 months')::date;
  today date := (now() at time zone 'utc')::date;
  v_since date;
  old_site boolean;
  step interval;
  f jsonb := visitor_filters(p_filters);
  every boolean := p_site is null and visitor_filters(p_filters) = '{}';
begin
  if p_interval is null or p_interval not in ('day', 'week', 'month') then raise exception 'Pick day, week or month'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return null; end if;
  if p_to - p_from > 5000 or (p_interval = 'day' and p_to - p_from > 1500) then raise exception 'Pick a shorter range'; end if;
  step := ('1 ' || p_interval)::interval;
  select min(x.day) into v_since from site_visitor_days x where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site);
  old_site := exists (select 1 from sites s where s.workspace_id = p_ws and (p_site is null or s.id = p_site) and s.created_at < now() - interval '13 months');

  return (
    -- Everyone who fits, looked up once: checking visitors one visit at a time took ten times as long.
    with who as materialized (
      select v.id from site_visitors v where not every and v.workspace_id = p_ws and (p_site is null or v.site_id = p_site) and visitor_fits(v, f)
    ),
    visit as materialized (
      select x.visitor_id, x.day from site_visitor_days x
      where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site) and x.day between before_from and p_to
        and (f = '{}' or x.visitor_id in (select w.id from who w))
    ),
    money as materialized (
      select m.day, m.amount from mrr_movements m
      where m.workspace_id = p_ws and m.kind = 'new' and m.day between before_from and p_to
        and (every or exists (
          select 1 from site_customers c
          where c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed and c.visitor_id in (select w.id from who w)))
    ),
    span as (
      select w.name, w.a, w.b,
             -- Every visit since the script went in is still here.
             v_since is not null and not (w.a < kept_from and old_site) and v_since <= case when w.name = 'now' then w.b else w.a end as counted
      from (values ('now', p_from, p_to), ('before', before_from, p_from - 1)) w(name, a, b)
    ),
    side as (
      select s.name, jsonb_build_object(
        'visitors', case when s.counted then (select count(distinct v.visitor_id) from visit v where v.day between s.a and s.b) end,
        'new_mrr', case when s.name = 'now' or every or s.counted then (select coalesce(sum(m.amount), 0) from money m where m.day between s.a and s.b) end,
        'customers', case when s.name = 'now' or every or s.counted then (select count(*) from money m where m.day between s.a and s.b) end,
        'tracked_mrr', case when s.counted then (select coalesce(sum(m.amount), 0) from money m where m.day between greatest(s.a, v_since) and s.b) end,
        'tracked_customers', case when s.counted then (select count(*) from money m where m.day between greatest(s.a, v_since) and s.b) end) as j
      from span s
    ),
    period as (
      select g::date as d, greatest(g::date, p_from) as a, least((g + step)::date - 1, p_to) as b
      from generate_series(date_trunc(p_interval, p_from::timestamp), p_to::timestamp, step) g
    ),
    came as (select date_trunc(p_interval, v.day::timestamp)::date as d, count(distinct v.visitor_id) as n from visit v where v.day >= p_from group by 1),
    paid as (select date_trunc(p_interval, m.day::timestamp)::date as d, sum(m.amount) as n from money m where m.day >= p_from group by 1)
    select jsonb_build_object(
      'since', v_since,
      'now', (select j from side where name = 'now'),
      'before', (select j from side where name = 'before'),
      'series', (select coalesce(jsonb_agg(jsonb_build_object(
          'period', p.d,
          'visitors', case when v_since <= p.b and not (p.a < kept_from and old_site) then coalesce(c.n, 0) end,
          'new_mrr', coalesce(q.n, 0)) order by p.d), '[]')
        from period p left join came c on c.d = p.d left join paid q on q.d = p.d),
      'goal', jsonb_build_object(
        'target', (select w.new_mrr_goal from workspaces w where w.id = p_ws),
        'new_mrr', (select coalesce(sum(d.new_mrr), 0) from mrr_daily d where d.workspace_id = p_ws and d.day between today - 29 and today)),
      'newest', (select jsonb_build_object('id', f.id, 'at', f.at) from feed_items f
        where f.workspace_id = p_ws and f.kind = 'signup' and f.at > now() - interval '7 days' order by f.at desc, f.id desc limit 1)));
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
      'browsers', (select jsonb_agg(jsonb_build_object('id', v.id, 'device', v.device, 'browser', v.browser, 'os', v.os, 'country', v.country, 'last_seen', v.last_seen) order by v.last_seen desc, v.id) from site_visitors v where v.id = any (v_ids)),
      'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', k.name, 'email', k.email, 'method', c.method, 'attributed', c.attributed, 'mrr', coalesce(d.mrr, 0),
          'canceled', coalesce(d.mrr, 0) = 0 and exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')) order by c.customer_id), '[]')
        from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
        left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
        where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids))))
    from site_visitors f where f.id = v_ids[1]);
end;
$fn$;

revoke all on function public.visitor_filters(jsonb) from public, anon, authenticated;
revoke all on function public.visitor_fits(public.site_visitors, jsonb) from public, anon, authenticated;
revoke all on function public.breakdown(uuid, text, date, date, uuid, jsonb) from public, anon;
revoke all on function public.overview(uuid, date, date, text, uuid, jsonb) from public, anon;
grant execute on function public.breakdown(uuid, text, date, date, uuid, jsonb) to authenticated, service_role;
grant execute on function public.overview(uuid, date, date, text, uuid, jsonb) to authenticated, service_role;
