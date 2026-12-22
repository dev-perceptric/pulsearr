-- PulseARR migration 012: the Overview (docs/m7-visitors.md section 8). The days each visitor came, so "Visitors" means
-- everyone who came in a range and not only those who came for the first time; a new MRR goal; feed items whose ids
-- stay the same when a customer is rebuilt; and the reads behind the Overview and its big moments.
--
--   site_visitor_days                 one per visitor and day they started a visit (UTC). Kept 13 months.
--   workspaces.new_mrr_goal           new MRR to reach in any 30 days, in cents of the workspace currency (null: none)
--   set_goal(p_ws, p_amount)          owners and admins; null removes it
--   overview(p_ws, p_from, p_to, p_interval, p_site) returns jsonb
--     since      the first day with a visit (null: none yet)
--     now        visitors, new_mrr and customers over [p_from, p_to], and tracked_mrr and tracked_customers: the same
--                money from `since` on, so a rate never divides months of customers by a week of visitors
--     before     the same over the window of the same length just before it. Null where that window isn't fully tracked.
--     series     visitors and new_mrr per day, week (from Monday) or month
--     goal       target (null: none) and new_mrr over the last 30 days, all websites
--     newest     the latest new customer of the last 7 days (id and at), or null
--     With p_site, only visitors of that website and customers first seen on it.
--   moment(p_ws, p_id) returns jsonb  one new or canceled customer from the feed: who, how much, where they came from,
--                                     since when they paid, and the reason they gave Stripe for leaving
--   channel_report and visitor_list   the same as in 011, with a website (and for the list a first source) to pick, and
--                                     channel_report's visitors counted from site_visitor_days
--   visitor_list and visitor_profile  also say who canceled: no MRR now, after paying before
-- "Visitors" is null for ranges older than the visits still kept: no number, rather than a low one.

create table if not exists public.site_visitor_days (
  visitor_id uuid not null references public.site_visitors (id) on delete cascade,
  day date not null,
  site_id uuid not null,
  workspace_id uuid not null,
  primary key (visitor_id, day),
  foreign key (site_id, workspace_id) references public.sites (id, workspace_id) on delete cascade
);
create index if not exists site_visitor_days_workspace on public.site_visitor_days (workspace_id, day);
create index if not exists site_visitor_days_day on public.site_visitor_days (day);
create index if not exists site_visitor_days_site on public.site_visitor_days (site_id);

alter table public.site_visitor_days enable row level security;
drop policy if exists "members read" on public.site_visitor_days;
create policy "members read" on public.site_visitor_days for select to authenticated using (is_member(workspace_id));
revoke all on public.site_visitor_days from public, anon, authenticated;
grant select on public.site_visitor_days to authenticated;
grant all on public.site_visitor_days to service_role;

-- Visits collected before this migration.
insert into public.site_visitor_days (visitor_id, day, site_id, workspace_id)
select e.visitor_id, (min(e.at) at time zone 'utc')::date, e.site_id, e.workspace_id
from public.site_events e where e.kind <> 'identify'
group by e.visitor_id, e.sid, e.site_id, e.workspace_id
on conflict (visitor_id, day) do nothing;

-- Feed items are written again whenever their customer changes: the same event keeps its id, so a link to it still
-- opens and an open feed doesn't show it twice.
create or replace function public.feed_item_id() returns trigger
language plpgsql set search_path = public as $fn$
begin
  new.id := md5(new.source_id::text || ':' || new.key)::uuid;
  return new;
end;
$fn$;
create or replace trigger feed_item_id before insert on public.feed_items for each row execute function public.feed_item_id();
update public.feed_items set id = md5(source_id::text || ':' || key)::uuid where id <> md5(source_id::text || ':' || key)::uuid;

-- The goal ---------------------------------------------------------------------

alter table public.workspaces add column if not exists new_mrr_goal bigint check (new_mrr_goal > 0);

create or replace function public.set_goal(p_ws uuid, p_amount bigint) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  if not is_admin(p_ws) then raise exception 'Not allowed'; end if;
  if p_amount is not null and (p_amount <= 0 or p_amount > 100000000000000) then raise exception 'Use an amount above zero'; end if;
  update workspaces set new_mrr_goal = p_amount where id = p_ws;
end;
$fn$;

-- Collecting (011, plus the day of each visit) ----------------------------------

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

/* Every event and visit after 13 months, anonymous visitors' events after 90 days, and anonymous visitors after 13 months, at most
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
  delete from site_visitor_days where (visitor_id, day) in (select x.visitor_id, x.day from site_visitor_days x where x.day < (now() at time zone 'utc' - interval '13 months')::date limit lim);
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

-- Reading (011, with more to pick) ---------------------------------------------
-- The new arguments have defaults, so calls from the version before keep working. The old ones go, or a call could
-- mean either.

drop function if exists public.channel_report(uuid, text, date, date);
drop function if exists public.visitor_list(uuid, text, text, timestamptz, uuid, int);

create or replace function public.channel_report(p_ws uuid, p_by text, p_from date, p_to date, p_site uuid default null)
returns table (label text, known boolean, visitors bigint, people bigint, customers bigint, new_mrr bigint, churned_mrr bigint, mrr bigint)
language plpgsql stable security definer set search_path = public as $fn$
declare
  -- Visitors that old are gone (prune_visits), so a count would be too low. Better none than a wrong one.
  gone boolean := p_from < (now() - interval '13 months')::date and exists (select 1 from sites s where s.workspace_id = p_ws and (p_site is null or s.id = p_site) and s.created_at < now() - interval '13 months');
begin
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing') then raise exception 'Pick channel, source, campaign or landing'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  return query
  with touch as (
    select v.id, v.person_id, v.first_seen,
           case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign else v.first_landing end as l
    from site_visitors v where v.workspace_id = p_ws and (p_site is null or v.site_id = p_site)
  ),
  seen as (
    select t.l, count(*) as n from touch t
    join (select distinct x.visitor_id from site_visitor_days x where x.workspace_id = p_ws and x.day between p_from and p_to) came on came.visitor_id = t.id
    group by t.l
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
    where m.workspace_id = p_ws and (p_site is null or k.customer_id is not null) and m.day between p_from and p_to and m.kind in ('new', 'churn') group by 1, 2
  ),
  live as (
    select k.l, k.customer_id is not null as ok, sum(d.mrr)::bigint as mrr
    from mrr_customer_days d left join linked k on k.source_id = d.source_id and k.customer_id = d.customer_id
    where d.workspace_id = p_ws and (p_site is null or k.customer_id is not null) and d.from_day <= p_to and (d.to_day is null or d.to_day > p_to) group by 1, 2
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
  p_before_id uuid default null, p_limit int default 50,
  p_source text default null, p_site uuid default null)
returns table (id uuid, person boolean, name text, email text, user_id text, channel text, source text, landing text, first_seen timestamptz,
  last_seen timestamptz, sessions bigint, pageviews bigint, customers bigint, mrr bigint, canceled boolean)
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
       and (p_site is null or p.site_id = p_site)
       and (p_source is null or p_source = (select v.first_source from site_visitors v where v.person_id = p.id order by v.first_seen, v.id limit 1))
       and (q is null or lower(p.email) like q or lower(p.name) like q or lower(p.user_id) like q)
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.person_id = p.id))
     order by p.last_seen desc, p.id desc limit lim)
    union all
    (select null, v.id, v.last_seen from site_visitors v
     where v.workspace_id = p_ws and v.person_id is null and p_show <> 'identified' and q is null
       and (p_site is null or v.site_id = p_site) and (p_source is null or v.first_source = p_source)
       and (p_before is null or (v.last_seen, v.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
       and (p_show <> 'customers' or exists (select 1 from site_customers c where c.visitor_id = v.id))
     order by v.last_seen desc, v.id desc limit lim)
  )
  select coalesce(g.pid, g.vid), g.pid is not null, coalesce(p.name, sc.name), coalesce(p.email, sc.email), p.user_id, f.first_channel, f.first_source, f.first_landing, f.first_seen, g.at,
         tot.sessions, tot.pageviews, sc.cnt, sc.mrr, sc.mrr = 0 and sc.left_us
  from page g
  left join site_people p on p.id = g.pid
  cross join lateral (select v.* from site_visitors v where v.person_id = g.pid or v.id = g.vid order by v.first_seen, v.id limit 1) f
  cross join lateral (select sum(v.sessions)::bigint as sessions, sum(v.pageviews)::bigint as pageviews from site_visitors v where v.person_id = g.pid or v.id = g.vid) tot
  cross join lateral (
    select count(*) as cnt, min(k.name) as name, min(k.email) as email, coalesce(sum(d.mrr), 0)::bigint as mrr,
           coalesce(bool_or(exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')), false) as left_us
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
      'customers', (select coalesce(jsonb_agg(jsonb_build_object('customer_id', c.customer_id, 'name', k.name, 'email', k.email, 'method', c.method, 'attributed', c.attributed, 'mrr', coalesce(d.mrr, 0),
          'canceled', coalesce(d.mrr, 0) = 0 and exists (select 1 from mrr_movements m where m.source_id = c.source_id and m.customer_id = c.customer_id and m.kind = 'churn')) order by c.customer_id), '[]')
        from site_customers c left join stripe_customers k on k.source_id = c.source_id and k.id = c.customer_id
        left join mrr_customer_days d on d.source_id = c.source_id and d.customer_id = c.customer_id and d.to_day is null
        where c.workspace_id = p_ws and (c.person_id = v_person or c.visitor_id = any (v_ids))))
    from site_visitors f where f.id = v_ids[1]);
end;
$fn$;

-- The Overview -----------------------------------------------------------------

create or replace function public.overview(p_ws uuid, p_from date, p_to date, p_interval text default 'day', p_site uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $fn$
declare
  before_from date := p_from - (p_to - p_from + 1);
  kept_from date := (now() at time zone 'utc' - interval '13 months')::date;
  today date := (now() at time zone 'utc')::date;
  v_since date;
  old_site boolean;
  step interval;
begin
  if p_interval is null or p_interval not in ('day', 'week', 'month') then raise exception 'Pick day, week or month'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return null; end if;
  if p_to - p_from > 5000 or (p_interval = 'day' and p_to - p_from > 1500) then raise exception 'Pick a shorter range'; end if;
  step := ('1 ' || p_interval)::interval;
  select min(x.day) into v_since from site_visitor_days x where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site);
  old_site := exists (select 1 from sites s where s.workspace_id = p_ws and (p_site is null or s.id = p_site) and s.created_at < now() - interval '13 months');

  return (
    with visit as materialized (
      select x.visitor_id, x.day from site_visitor_days x
      where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site) and x.day between before_from and p_to
    ),
    money as materialized (
      select m.day, m.amount from mrr_movements m
      where m.workspace_id = p_ws and m.kind = 'new' and m.day between before_from and p_to
        and (p_site is null or exists (
          select 1 from site_customers c join site_visitors v on v.id = c.visitor_id
          where c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed and v.site_id = p_site))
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
        'new_mrr', case when s.name = 'now' or p_site is null or s.counted then (select coalesce(sum(m.amount), 0) from money m where m.day between s.a and s.b) end,
        'customers', case when s.name = 'now' or p_site is null or s.counted then (select count(*) from money m where m.day between s.a and s.b) end,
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

create or replace function public.moment(p_ws uuid, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $fn$
begin
  if not coalesce(is_member(p_ws), false) then return null; end if;
  return (
    select jsonb_build_object(
      'id', f.id, 'kind', f.kind, 'at', f.at, 'amount', f.amount, 'currency', f.currency, 'customer_id', f.customer_id,
      'name', coalesce(k.name, p.name), 'email', coalesce(k.email, p.email),
      'visitor', coalesce(c.person_id, c.visitor_id),
      'channel', case when c.attributed then v.first_channel end,
      'source', case when c.attributed then v.first_source end,
      -- When they last started paying, before this.
      'since', (select max(m.at) from mrr_movements m
        where m.source_id = f.source_id and m.customer_id = f.customer_id and m.kind in ('new', 'reactivation') and m.at <= f.at),
      'feedback', gone.feedback, 'comment', gone.comment)
    from feed_items f
    left join stripe_customers k on k.source_id = f.source_id and k.id = f.customer_id
    left join site_customers c on c.source_id = f.source_id and c.customer_id = f.customer_id
    left join site_visitors v on v.id = c.visitor_id
    left join site_people p on p.id = c.person_id
    left join lateral (
      -- The subscription that ended nearest to this moment.
      select s.raw #>> '{cancellation_details,feedback}' as feedback, s.raw #>> '{cancellation_details,comment}' as comment
      from stripe_subscriptions s
      where f.kind = 'cancel' and s.source_id = f.source_id and s.customer_id = f.customer_id and coalesce(s.ended_at, s.canceled_at) is not null
      order by abs(extract(epoch from coalesce(s.ended_at, s.canceled_at) - f.at)), s.id limit 1
    ) gone on true
    where f.id = p_id and f.workspace_id = p_ws and f.kind in ('signup', 'cancel'));
end;
$fn$;

revoke all on function public.feed_item_id() from public, anon, authenticated;
revoke all on function public.set_goal(uuid, bigint) from public, anon;
revoke all on function public.overview(uuid, date, date, text, uuid) from public, anon;
revoke all on function public.moment(uuid, uuid) from public, anon;
revoke all on function public.channel_report(uuid, text, date, date, uuid) from public, anon;
revoke all on function public.visitor_list(uuid, text, text, timestamptz, uuid, int, text, uuid) from public, anon;
grant execute on function public.set_goal(uuid, bigint) to authenticated, service_role;
grant execute on function public.overview(uuid, date, date, text, uuid) to authenticated, service_role;
grant execute on function public.moment(uuid, uuid) to authenticated, service_role;
grant execute on function public.channel_report(uuid, text, date, date, uuid) to authenticated, service_role;
grant execute on function public.visitor_list(uuid, text, text, timestamptz, uuid, int, text, uuid) to authenticated, service_role;
