-- PulseARR migration 020: Explore (docs/analytics-plan.md, release 1).
--
--   explore(p_ws, p_by, p_from, p_to, p_site, p_filters)
--     breakdown() with two more things: `people`, who said who they are for the first time (site_people.first_seen, UTC),
--     and every number for the same number of days before (before_*). Splitting a row again is the same read with that
--     row as one more filter, so the parts add up to the row and the rows to overview()'s numbers.
--     A person counts once, in the row of the browser they were first seen on, as their revenue does.
--     tracked_* leave out customers from before the first visit, as in overview(), so rates don't count them.
--     The before_* numbers are null when visits weren't counted for all of those days, as in overview().
--   explore_customers(p_ws, p_from, p_to, p_site, p_filters) returns jsonb
--     {total, new_mrr, rows}: the customers behind a row, most new MRR first. total and new_mrr cover all of them, rows
--     the first 200. With nothing picked it's every new customer, those no visit was seen for included.
--   saved_views          an Explore the team keeps: its name and what's picked, as the address writes it
--   save_view(p_ws, p_id, p_name, p_query)      any member. The browser makes the id, so a retry saves it once.
--   delete_view(p_id)                           whoever saved it, or an owner or admin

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
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing', 'country', 'device', 'browser', 'os') then raise exception 'Pick what to break down by'; end if;
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return; end if;
  if p_to - p_from > 5000 then raise exception 'Pick a shorter range'; end if;
  since := (select min(x.day) from site_visitor_days x where x.workspace_id = p_ws and (p_site is null or x.site_id = p_site));
  before_counted := coalesce(since <= before_from, false)
    and not (before_from < kept_from and old_site);
  return query
  with who as materialized (
    select v.id, case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign when 'landing' then v.first_landing
                           when 'country' then v.country when 'device' then v.device when 'browser' then v.browser else v.os end as l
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

create or replace function public.explore_customers(p_ws uuid, p_from date, p_to date, p_site uuid default null, p_filters jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  f jsonb := visitor_filters(p_filters);
  every boolean := p_site is null and visitor_filters(p_filters) = '{}';
begin
  if not coalesce(is_member(p_ws), false) or p_from is null or p_to is null or p_to < p_from then return null; end if;
  return (
    with hits as materialized (
      select m.source_id, m.customer_id, m.day, m.amount, v.id as visitor_id, v.person_id, v.first_source,
             row_number() over (order by m.amount desc, m.day desc, m.source_id, m.customer_id, m.id) as n
      from mrr_movements m
      left join site_customers c on c.source_id = m.source_id and c.customer_id = m.customer_id and c.attributed
      left join site_visitors v on v.id = c.visitor_id and (p_site is null or v.site_id = p_site) and (f = '{}' or visitor_fits(v, f))
      where m.workspace_id = p_ws and m.kind = 'new' and m.day between p_from and p_to and (every or v.id is not null)
    )
    select jsonb_build_object(
      'total', (select count(*) from hits),
      'new_mrr', (select coalesce(sum(h.amount), 0) from hits h),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('source_id', h.source_id, 'customer_id', h.customer_id, 'name', nullif(btrim(k.name), ''), 'email', nullif(btrim(k.email), ''),
                 'day', h.day, 'new_mrr', h.amount, 'mrr', coalesce(d.mrr, 0), 'source', h.first_source, 'visitor', coalesce(h.person_id, h.visitor_id)) order by h.n)
        from hits h
        left join stripe_customers k on k.source_id = h.source_id and k.id = h.customer_id
        left join mrr_customer_days d on d.source_id = h.source_id and d.customer_id = h.customer_id and d.to_day is null
        where h.n <= 200), '[]'::jsonb)));
end;
$fn$;

revoke all on function public.explore(uuid, text, date, date, uuid, jsonb) from public, anon;
revoke all on function public.explore_customers(uuid, date, date, uuid, jsonb) from public, anon;
grant execute on function public.explore(uuid, text, date, date, uuid, jsonb) to authenticated, service_role;
grant execute on function public.explore_customers(uuid, date, date, uuid, jsonb) to authenticated, service_role;

-- Saved views -------------------------------------------------------------------

create table if not exists public.saved_views (
  id uuid primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  query text not null check (char_length(query) <= 4000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists saved_views_workspace on public.saved_views (workspace_id, created_at);
create index if not exists saved_views_created_by on public.saved_views (created_by);

alter table public.saved_views enable row level security;
drop policy if exists "members read" on public.saved_views;
create policy "members read" on public.saved_views for select to authenticated using (is_member(workspace_id));
revoke all on public.saved_views from public, anon, authenticated;
grant select on public.saved_views to authenticated;
grant all on public.saved_views to service_role;

create or replace function public.save_view(p_ws uuid, p_id uuid, p_name text, p_query text) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  if not coalesce(is_member(p_ws), false) then raise exception 'Not allowed'; end if;
  if char_length(v_name) not between 1 and 80 then raise exception 'Use a name of up to 80 characters'; end if;
  -- One at a time per workspace, so two people saving at once can't both take the last place.
  perform 1 from workspaces w where w.id = p_ws for no key update;
  if exists (select 1 from saved_views v where v.id = p_id and v.workspace_id = p_ws) then return; end if;
  if (select count(*) from saved_views v where v.workspace_id = p_ws) >= 50 then raise exception 'You have 50 saved views. Delete one first.'; end if;
  insert into saved_views (id, workspace_id, name, query, created_by) values (p_id, p_ws, v_name, p_query, auth.uid());
end;
$fn$;

/* Deleting one that's already gone is fine, so a retry never fails. */
create or replace function public.delete_view(p_id uuid) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  v record;
begin
  select x.workspace_id, x.created_by into v from saved_views x where x.id = p_id;
  if not found or not coalesce(is_member(v.workspace_id), false) then return; end if;
  if v.created_by is distinct from auth.uid() and not coalesce(is_admin(v.workspace_id), false) then raise exception 'Ask whoever saved it, or an owner or admin'; end if;
  delete from saved_views where id = p_id;
end;
$fn$;

revoke all on function public.save_view(uuid, uuid, text, text) from public, anon;
revoke all on function public.delete_view(uuid) from public, anon;
grant execute on function public.save_view(uuid, uuid, text, text) to authenticated, service_role;
grant execute on function public.delete_view(uuid) to authenticated, service_role;
