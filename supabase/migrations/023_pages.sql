-- PulseARR migration 023: Pages, time on page, who's on now and busiest hours (docs/analytics-plan.md, release 1).
--
--   site_events.seconds    how long a page view was on screen, 0 to 1,800. Null when the browser never said.
--   collect_time(p_key, p_host, p_ip_hash, p_time)
--     keeps that time on the page view it belongs to. It comes after the view, may come more than once, and the longest
--     wins. It never counts toward a plan or the website's daily limit, and it has limits of its own.
--   pages(p_ws, p_from, p_to, p_site, p_filters) returns jsonb
--     {views, before_views, visits, visit_views, visit_seconds, ended, one_page, total, rows}: the days as a whole and
--     every page, most visitors first (the first 1,000, and any page a new customer saw).
--   page(p_ws, p_path, p_from, p_to, p_site, p_filters) returns jsonb
--     one page: its days, where people were before and after it, and the new customers who saw it before they paid.
--   on_now(p_ws, p_site) returns jsonb       who did something in the last 5 minutes, paying customers first
--   busy_hours(p_ws, p_from, p_to, p_tz, p_site, p_filters)     visits by weekday and hour, in the reader's time zone
--
-- Page views of people nobody has named are kept 90 days, so pages() and page() go back that far and no further.
-- A visit belongs to the day it started, and it's read a day past both ends of the range, so midnight never cuts one in
-- two. It has ended once 30 minutes pass with nothing new, as the script's cookie does: someone still reading hasn't
-- left. A customer's new MRR shows on every page they saw before paying, so that column is never added up.

alter table public.site_events add column if not exists seconds smallint;
do $do$ begin
  if not exists (select 1 from pg_constraint where conname = 'site_events_seconds' and conrelid = 'public.site_events'::regclass) then
    alter table public.site_events add constraint site_events_seconds check (seconds between 0 and 1800);
  end if;
end $do$;
create index if not exists site_events_views on public.site_events (workspace_id, at) where kind = 'pageview';
create index if not exists site_events_starts on public.site_events (workspace_id, at) where source is not null;

-- Collecting time ---------------------------------------------------------------

create or replace function public.collect_time(p_key text, p_host text, p_ip_hash text, p_time jsonb) returns text
language plpgsql security definer set search_path = public as $fn$
declare
  s record;
begin
  select x.id, x.domain into s from sites x where x.key = p_key;
  if not found then return 'unknown'; end if;
  if p_host is distinct from s.domain and right(coalesce(p_host, ''), char_length(s.domain) + 1) <> '.' || s.domain then return 'unknown'; end if;
  if not take_rate('time:' || p_ip_hash, 300, 60) or not take_rate('time-site:' || s.id::text, 500000, 86400) then return 'busy'; end if;
  -- Only a view of the same browser, from today or yesterday. One that isn't there (deleted, or never arrived) is dropped.
  update site_events e set seconds = least((p_time ->> 'seconds')::int, 1800)
  from site_visitors v
  where e.site_id = s.id and e.eid = (p_time ->> 'eid')::uuid and e.kind = 'pageview' and e.at > now() - interval '1 day'
    and v.id = e.visitor_id and v.vid = (p_time ->> 'vid')::uuid
    and coalesce(e.seconds, -1) < least((p_time ->> 'seconds')::int, 1800);
  return 'ok';
end;
$fn$;
revoke all on function public.collect_time(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.collect_time(text, text, text, jsonb) to service_role;

-- Pages -------------------------------------------------------------------------

/* The new customers of a range and the pages each saw before paying, on any of their browsers. */
create or replace function public.page_buyers(p_ws uuid, p_from date, p_to date, p_site uuid, f jsonb)
returns table (path text, source_id uuid, customer_id text, day date, amount bigint, visitor_id uuid, person_id uuid, first_source text)
language sql stable set search_path = public as $fn$
  select distinct e.path, m.source_id, m.customer_id, m.day, m.amount, v.id, v.person_id, v.first_source
  from mrr_movements m
  join site_customers c on c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed
  join site_visitors v on v.id = c.visitor_id
  join site_visitors b on b.id = v.id or b.person_id = v.person_id
  join site_events e on e.visitor_id = b.id and e.kind = 'pageview' and e.at <= m.at
  where m.workspace_id = p_ws and m.kind = 'new' and m.day between p_from and p_to
    and (p_site is null or v.site_id = p_site) and (f = '{}' or visitor_fits(v, f))
$fn$;

create or replace function public.pages(p_ws uuid, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off set work_mem = '64MB' as $fn$
declare
  f jsonb := visitor_filters(p_filters);
  t_from timestamptz := p_from::timestamp at time zone 'utc';
  t_to timestamptz := (p_to + 1)::timestamp at time zone 'utc';
  day constant interval := '1 day';
  kept_from date := (now() at time zone 'utc')::date - 90;
  before_from date := p_from - (p_to - p_from + 1);
  since date;
begin
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return null; end if;
  if p_from < kept_from then raise exception 'Pages go back 90 days'; end if;
  since := (select min(x.day) from site_visitor_days x where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site));
  return (
    -- A page loaded again straight away is one stop, so nobody comes from or goes to the page they're on.
    with ev as materialized (
      select e.visitor_id, e.sid, e.path, e.at, e.seconds, lead(e.at) over w is null as is_last, lag(e.path) over w is distinct from e.path as stop
      from site_events e
      where e.workspace_id = p_ws and e.kind = 'pageview' and e.at >= t_from - day and e.at < t_to + day and (p_site is null or e.site_id = p_site)
        and (f = '{}' or e.visitor_id in (select v.id from site_visitors v where v.workspace_id = p_ws and visitor_fits(v, f)))
      window w as (partition by e.visitor_id, e.sid order by e.at, e.id)
    ),
    visit as (
      select count(*) as n, sum(x.n) as views, sum(x.secs) filter (where x.timed = x.n) as secs, count(*) filter (where x.timed = x.n) as timed,
             count(*) filter (where x.ended) as ended, count(*) filter (where x.ended and x.n = 1) as one_page
      from (select min(e.at) as began, count(*) as n, count(e.seconds) as timed, sum(e.seconds) as secs, max(e.at) < now() - interval '30 minutes' as ended
            from ev e group by e.visitor_id, e.sid) x
      where x.began >= t_from and x.began < t_to
    ),
    page as (
      select s.path, count(*) as visitors, sum(s.views) as views, sum(s.secs) as secs, sum(s.timed) as timed, sum(s.stops) as stops, sum(s.lefts) as lefts
      from (select e.path, e.visitor_id, count(*) as views, sum(e.seconds) as secs, count(e.seconds) as timed, count(*) filter (where e.stop) as stops,
                   count(*) filter (where e.is_last and e.at < now() - interval '30 minutes') as lefts
            from ev e where e.at >= t_from and e.at < t_to group by 1, 2) s
      group by 1
    ),
    paid as (
      select b.path, count(*) as customers, sum(b.amount) as new_mrr from page_buyers(p_ws, p_from, p_to, p_site, f) b group by 1
    ),
    listed as (
      select coalesce(p.path, b.path) as path, coalesce(p.visitors, 0) as visitors, coalesce(p.views, 0) as views, p.secs, p.timed, coalesce(p.stops, 0) as stops, coalesce(p.lefts, 0) as lefts,
             coalesce(b.customers, 0) as customers, coalesce(b.new_mrr, 0) as new_mrr,
             row_number() over (order by coalesce(p.visitors, 0) desc, coalesce(p.views, 0) desc, coalesce(p.path, b.path)) as n
      from page p full join paid b on b.path = p.path
    )
    select jsonb_build_object(
      'views', (select coalesce(sum(p.views), 0) from page p),
      'before_views', case when since <= before_from and before_from >= kept_from then (
        select count(*) from site_events e where e.workspace_id = p_ws and e.kind = 'pageview' and e.at >= before_from::timestamp at time zone 'utc' and e.at < t_from
          and (p_site is null or e.site_id = p_site)
          and (f = '{}' or e.visitor_id in (select v.id from site_visitors v where v.workspace_id = p_ws and visitor_fits(v, f)))) end,
      'visits', v.n, 'visit_views', coalesce(v.views, 0), 'visit_seconds', case when v.timed > 0 then v.secs / v.timed end, 'ended', v.ended, 'one_page', v.one_page,
      'total', (select count(*) from listed),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object('path', l.path, 'visitors', l.visitors, 'views', l.views, 'seconds', case when l.timed > 0 then l.secs::numeric / l.timed end,
                 'stops', l.stops, 'lefts', l.lefts, 'customers', l.customers, 'new_mrr', l.new_mrr) order by l.n), '[]'::jsonb) from listed l where l.n <= 1000 or l.customers > 0))
    from visit v);
end;
$fn$;

create or replace function public.page(p_ws uuid, p_path text, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off set work_mem = '64MB' as $fn$
declare
  f jsonb := visitor_filters(p_filters);
  t_from timestamptz := p_from::timestamp at time zone 'utc';
  t_to timestamptz := (p_to + 1)::timestamp at time zone 'utc';
  day constant interval := '1 day';
begin
  if not coalesce(is_member(p_ws), false) or p_path is null or p_from is null or p_to is null or p_to < p_from then return null; end if;
  if p_from < (now() at time zone 'utc')::date - 90 then raise exception 'Pages go back 90 days'; end if;
  return (
    with here as (
      select distinct e.visitor_id, e.sid from site_events e
      where e.workspace_id = p_ws and e.kind = 'pageview' and e.path = p_path and e.at >= t_from and e.at < t_to and (p_site is null or e.site_id = p_site)
        and (f = '{}' or e.visitor_id in (select v.id from site_visitors v where v.workspace_id = p_ws and visitor_fits(v, f)))
    ),
    -- The whole visits this page was in, and its stops as in pages().
    ev as materialized (
      select e.visitor_id, e.sid, e.id, e.path, e.at, e.seconds, lag(e.path) over w is distinct from e.path as stop, max(e.at) over (partition by e.visitor_id, e.sid) as last_at
      from here h join site_events e on e.visitor_id = h.visitor_id and e.sid = h.sid
      where e.kind = 'pageview' and e.at >= t_from - day and e.at < t_to + day
      window w as (partition by e.visitor_id, e.sid order by e.at, e.id)
    ),
    stops as (
      select e.path, e.at, e.last_at, lag(e.path) over w as before, lead(e.path) over w as after from ev e where e.stop window w as (partition by e.visitor_id, e.sid order by e.at, e.id)
    ),
    mine as (select * from stops s where s.path = p_path and s.at >= t_from and s.at < t_to),
    seen as (select e.visitor_id, e.at, e.seconds from ev e where e.path = p_path and e.at >= t_from and e.at < t_to),
    days as (select (s.at at time zone 'utc')::date as d, count(*) as n from seen s group by 1),
    paid as materialized (
      select b.*, row_number() over (order by b.amount desc, b.day desc, b.source_id, b.customer_id) as n from page_buyers(p_ws, p_from, p_to, p_site, f) b where b.path = p_path
    )
    select jsonb_build_object(
      'visitors', (select count(distinct s.visitor_id) from seen s),
      'views', (select count(*) from seen),
      'seconds', (select avg(s.seconds) from seen s),
      'days', (select jsonb_agg(jsonb_build_object('day', g::date, 'views', coalesce(d.n, 0)) order by g) from generate_series(p_from, p_to, day) g left join days d on d.d = g::date),
      'stops', (select count(*) from mine),
      -- Null is where a visit began.
      'before', (select coalesce(jsonb_agg(jsonb_build_object('path', x.before, 'n', x.n) order by x.n desc, x.before), '[]'::jsonb)
                 from (select m.before, count(*) as n from mine m group by 1 order by 2 desc, 1 limit 5) x),
      -- Null is a visit that ended here. Someone who may still be reading isn't counted either way.
      'after', (select coalesce(jsonb_agg(jsonb_build_object('path', x.after, 'n', x.n) order by x.n desc, x.after), '[]'::jsonb)
                from (select m.after, count(*) as n from mine m where m.after is not null or m.last_at < now() - interval '30 minutes' group by 1 order by 2 desc, 1 limit 5) x),
      'reading', (select count(*) from mine m where m.after is null and m.last_at >= now() - interval '30 minutes'),
      'customers', (select count(*) from paid),
      'new_mrr', (select coalesce(sum(p.amount), 0) from paid p),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('source_id', p.source_id, 'customer_id', p.customer_id, 'name', nullif(btrim(k.name), ''), 'email', nullif(btrim(k.email), ''),
                 'day', p.day, 'new_mrr', p.amount, 'source', p.first_source, 'visitor', coalesce(p.person_id, p.visitor_id)) order by p.n)
        from paid p left join stripe_customers k on k.source_id = p.source_id and k.id = p.customer_id where p.n <= 50), '[]'::jsonb)));
end;
$fn$;

-- Now, and when -----------------------------------------------------------------

create or replace function public.on_now(p_ws uuid, p_site uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $fn$
begin
  if not coalesce(is_member(p_ws), false) then return null; end if;
  return (
    with here as materialized (
      select coalesce(v.person_id, v.id) as who, v.person_id, (array_agg(v.id order by v.last_seen desc, v.id))[1] as vid, max(v.last_seen) as at
      from site_visitors v where v.workspace_id = p_ws and v.last_seen > now() - interval '5 minutes' and (p_site is null or v.site_id = p_site)
      group by 1, 2
    ),
    paying as (
      select h.who, count(c.customer_id) as customers, min(k.name) as name, min(k.email) as email, coalesce(sum(d.mrr), 0)::bigint as mrr
      from here h join site_customers c on c.workspace_id = p_ws and (c.person_id = h.person_id or c.visitor_id = h.vid)
      left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
      left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
      group by 1
    ),
    listed as (
      select h.who, h.vid, h.at, p.name, p.email, p.user_id, y.name as c_name, y.email as c_email, coalesce(y.mrr, 0) as mrr,
             row_number() over (order by coalesce(y.mrr, 0) desc, h.at desc, h.who) as n
      from here h left join site_people p on p.id = h.person_id left join paying y on y.who = h.who
    )
    select jsonb_build_object('total', (select count(*) from here), 'paying', (select count(*) from listed l where l.mrr > 0),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('id', l.who, 'name', coalesce(l.name, l.c_name), 'email', coalesce(l.email, l.c_email), 'user_id', l.user_id, 'mrr', l.mrr, 'at', l.at,
                 'path', (select e.path from site_events e where e.visitor_id = l.vid and e.kind = 'pageview' order by e.at desc, e.id desc limit 1)) order by l.n)
        from listed l where l.n <= 20), '[]'::jsonb)));
end;
$fn$;

create or replace function public.busy_hours(p_ws uuid, p_from date, p_to date, p_tz text default 'UTC', p_site uuid default null, p_filters jsonb default null)
returns table (dow int, hour int, visits bigint)
language plpgsql stable security definer set search_path = public as $fn$
declare
  f jsonb := visitor_filters(p_filters);
begin
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  if p_from < (now() at time zone 'utc')::date - 90 then raise exception 'Hours go back 90 days'; end if;
  -- A browser can name a time zone this database doesn't have ("Etc/Unknown"). Then it's UTC.
  begin
    perform now() at time zone p_tz;
  exception when invalid_parameter_value then
    p_tz := 'UTC';
  end;
  -- An event with a source is the first of its visit (collect). Monday is 1 and Sunday 7.
  return query
  select extract(isodow from e.at at time zone p_tz)::int, extract(hour from e.at at time zone p_tz)::int, count(*)
  from site_events e
  where e.workspace_id = p_ws and e.source is not null and (p_site is null or e.site_id = p_site)
    and (f = '{}' or e.visitor_id in (select v.id from site_visitors v where v.workspace_id = p_ws and visitor_fits(v, f)))
    and e.at >= p_from::timestamp at time zone p_tz and e.at < (p_to + 1)::timestamp at time zone p_tz
  group by 1, 2 order by 1, 2;
end;
$fn$;

revoke all on function public.page_buyers(uuid, date, date, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.pages(uuid, date, date, uuid, jsonb) from public, anon;
revoke all on function public.page(uuid, text, date, date, uuid, jsonb) from public, anon;
revoke all on function public.on_now(uuid, uuid) from public, anon;
revoke all on function public.busy_hours(uuid, date, date, text, uuid, jsonb) from public, anon;
grant execute on function public.pages(uuid, date, date, uuid, jsonb) to authenticated, service_role;
grant execute on function public.page(uuid, text, date, date, uuid, jsonb) to authenticated, service_role;
grant execute on function public.on_now(uuid, uuid) to authenticated, service_role;
grant execute on function public.busy_hours(uuid, date, date, text, uuid, jsonb) to authenticated, service_role;
