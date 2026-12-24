-- PulseARR migration 018: the read functions behind Customers and Cohorts (docs/m2-plan.md). The read
-- functions run as the caller (security invoker), so row level security decides: a non-member gets null or no rows.
-- Money is whole cents in the workspace currency unless it says otherwise, as in 009_mrr.sql.
--
-- A customer's status, the first that fits:
--   past_due   a subscription is past due or unpaid (it still counts in MRR for its first 30 days late)
--   active     MRR above 0
--   paused     a subscription is paused
--   trialing   a subscription is on trial
--   free       a live subscription that adds no MRR (a 100% coupon, a $0 plan)
--   canceled   had MRR before
--   none       never had MRR, and no live subscription
--
--   customer_rows(p_ws uuid) returns table (source_id, customer_id, name, email, created, since, mrr, status)
--     Every customer. `since` is the day their first MRR began. One deleted in Stripe stays only if it ever had MRR.
--   customer_plans(p_source uuid, p_customer text) returns jsonb
--     The names of the plans on their subscriptions that haven't ended, in order.
--   customer_list(p_ws uuid, p_search text, p_status text, p_sort text, p_limit int, p_offset int) returns jsonb
--     {total, mrr, rows}: total and mrr cover every match, rows is one page of them (p_limit null: all, for the
--     export). p_search looks in the name, email and id. p_status is null (all), a status above, or 'paying': MRR
--     above 0, so its total is the dashboard's active customers. p_sort: 'mrr', 'newest' or 'name'. One jsonb value,
--     so the API's row limit never cuts an export short.
--   customer_profile(p_ws uuid, p_source uuid, p_customer text) returns jsonb
--     The row above plus: subscriptions, days (their MRR over time), paid (payments less refunds, one amount per
--     currency they paid in, never converted) and events (the feed's items and each payment, newest first).
--     visitor is who they were on the team's website and source where that visit came from, each null when nobody
--     matched (site_customers). Null when there's no such customer in the workspace.
--   cohort_retention(p_ws uuid, p_months int, p_today date) returns table (cohort, month, customers, start_mrr, active, mrr, partial)
--     Customers grouped by the calendar month their first MRR began, for the last p_months months (1 to 36, this one
--     included). customers and start_mrr are the group's size and its first MRR. Each row is the group at the end of
--     the month `month` months later: how many have MRR above 0, and how much. For the month still running it's as
--     of p_today (null: today, UTC) and `partial` is true.

-- Customers --------------------------------------------------------------------

create or replace function public.customer_rows(p_ws uuid)
returns table (source_id uuid, customer_id text, name text, email text, created timestamptz, since date, mrr bigint, status text)
language sql stable security invoker set search_path = public as $fn$
  with firsts as (
    select m.source_id, m.customer_id, min(m.day) as since from mrr_movements m where m.workspace_id = p_ws group by 1, 2
  ), cur as (
    select d.source_id, d.customer_id, d.mrr from mrr_customer_days d where d.workspace_id = p_ws and d.to_day is null
  ), subs as (
    select s.source_id, s.customer_id,
           bool_or(s.status in ('past_due', 'unpaid')) as late,
           bool_or(s.status = 'paused' or (s.pause_collection is not null and s.status in ('active', 'trialing'))) as paused,
           bool_or(s.status = 'trialing') as trialing,
           bool_or(s.status = 'active') as live
    from stripe_subscriptions s where s.workspace_id = p_ws group by 1, 2
  ), ids as (
    select c.source_id, c.id as customer_id from stripe_customers c where c.workspace_id = p_ws and not c.deleted
    union
    select f.source_id, f.customer_id from firsts f
  )
  select i.source_id, i.customer_id, nullif(btrim(c.name), ''), nullif(btrim(c.email), ''), c.created, f.since, coalesce(cur.mrr, 0),
         case
           when s.late then 'past_due'
           when cur.mrr > 0 then 'active'
           when s.paused then 'paused'
           when s.trialing then 'trialing'
           when s.live then 'free'
           when f.since is not null then 'canceled'
           else 'none'
         end
  from ids i
  left join stripe_customers c on c.source_id = i.source_id and c.id = i.customer_id
  left join firsts f on f.source_id = i.source_id and f.customer_id = i.customer_id
  left join cur on cur.source_id = i.source_id and cur.customer_id = i.customer_id
  left join subs s on s.source_id = i.source_id and s.customer_id = i.customer_id
$fn$;

create or replace function public.customer_plans(p_source uuid, p_customer text) returns jsonb
language sql stable security invoker set search_path = public as $fn$
  select coalesce(jsonb_agg(x.plan order by x.plan), '[]'::jsonb)
  from (
    select distinct coalesce(nullif(p.name, ''), nullif(pr.raw ->> 'nickname', ''), i.price_id) as plan
    from stripe_subscriptions s
    join stripe_subscription_items i on i.source_id = s.source_id and i.subscription_id = s.id
    left join stripe_prices pr on pr.source_id = i.source_id and pr.id = i.price_id
    left join stripe_products p on p.source_id = pr.source_id and p.id = pr.product_id
    where s.source_id = p_source and s.customer_id = p_customer and s.status not in ('canceled', 'incomplete', 'incomplete_expired')
  ) x
  where x.plan is not null
$fn$;

create or replace function public.customer_list(p_ws uuid, p_search text default null, p_status text default null, p_sort text default 'mrr',
                                                p_limit int default null, p_offset int default 0)
returns jsonb
language plpgsql stable security invoker set search_path = public as $fn$
declare
  q text := lower(btrim(coalesce(p_search, '')));
  v jsonb;
begin
  if p_status is not null and p_status not in ('paying', 'active', 'past_due', 'paused', 'trialing', 'free', 'canceled', 'none') then raise exception 'Unknown status'; end if;
  if p_sort is null or p_sort not in ('mrr', 'newest', 'name') then raise exception 'Unknown sort'; end if;
  if not exists (select 1 from workspaces w where w.id = p_ws) then return null; end if;
  with hits as materialized (
    select r.*,
           row_number() over (order by
             case when p_sort = 'mrr' then r.mrr end desc,
             case when p_sort = 'newest' then r.since end desc nulls last,
             case when p_sort = 'newest' then r.created end desc nulls last,
             lower(coalesce(r.name, r.email, r.customer_id)), r.customer_id, r.source_id) as n
    from customer_rows(p_ws) r
    where (p_status is null or (p_status = 'paying' and r.mrr > 0) or r.status = p_status)
      and (q = '' or position(q in lower(coalesce(r.name, ''))) > 0 or position(q in lower(coalesce(r.email, ''))) > 0 or position(q in lower(r.customer_id)) > 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from hits),
    'mrr', (select coalesce(sum(h.mrr), 0) from hits h),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('source_id', h.source_id, 'customer_id', h.customer_id, 'name', h.name, 'email', h.email, 'created', h.created,
               'since', h.since, 'mrr', h.mrr, 'status', h.status, 'plans', customer_plans(h.source_id, h.customer_id)) order by h.n)
      from hits h
      where h.n > greatest(coalesce(p_offset, 0), 0) and (p_limit is null or h.n <= greatest(coalesce(p_offset, 0), 0)::bigint + greatest(p_limit, 1))
    ), '[]'::jsonb))
    into v;
  return v;
end;
$fn$;

create or replace function public.customer_profile(p_ws uuid, p_source uuid, p_customer text) returns jsonb
language sql stable security invoker set search_path = public as $fn$
  select jsonb_build_object(
    'source_id', r.source_id, 'customer_id', r.customer_id, 'name', r.name, 'email', r.email, 'created', r.created, 'since', r.since,
    'mrr', r.mrr, 'status', r.status, 'plans', customer_plans(r.source_id, r.customer_id),
    'visitor', (select coalesce(c.person_id, c.visitor_id) from site_customers c where c.source_id = r.source_id and c.customer_id = r.customer_id),
    'source', (select v.first_source from site_customers c join site_visitors v on v.id = c.visitor_id
               where c.source_id = r.source_id and c.customer_id = r.customer_id and c.attributed),
    'subscriptions', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'status', s.status, 'start', coalesce(s.start_date, s.created), 'trial_end', s.trial_end,
               'period_end', s.current_period_end, 'cancel_at', coalesce(s.cancel_at, case when s.cancel_at_period_end then s.current_period_end end),
               'ended_at', s.ended_at, 'paused', s.pause_collection is not null,
               'plans', coalesce((
                 select jsonb_agg(jsonb_build_object('name', coalesce(nullif(p.name, ''), nullif(pr.raw ->> 'nickname', ''), i.price_id), 'quantity', i.quantity) order by i.created, i.id)
                 from stripe_subscription_items i
                 left join stripe_prices pr on pr.source_id = i.source_id and pr.id = i.price_id
                 left join stripe_products p on p.source_id = pr.source_id and p.id = pr.product_id
                 where i.source_id = s.source_id and i.subscription_id = s.id), '[]'::jsonb))
             order by s.ended_at desc nulls first, s.created desc, s.id)
      from stripe_subscriptions s where s.source_id = r.source_id and s.customer_id = r.customer_id), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('from', d.from_day, 'to', d.to_day, 'mrr', d.mrr) order by d.from_day)
      from mrr_customer_days d where d.source_id = r.source_id and d.customer_id = r.customer_id), '[]'::jsonb),
    'paid', coalesce((
      select jsonb_agg(jsonb_build_object('currency', x.currency, 'amount', x.amount) order by x.amount desc, x.currency)
      from (
        select c.currency, sum(coalesce((c.raw ->> 'amount_captured')::bigint, c.amount) - coalesce(c.amount_refunded, 0)) as amount
        from stripe_charges c
        where c.source_id = r.source_id and c.customer_id = r.customer_id and c.status = 'succeeded' and c.currency is not null
        group by c.currency
      ) x), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'kind', e.kind, 'at', e.at, 'amount', e.amount, 'currency', e.currency,
               'original_amount', e.original_amount, 'original_currency', e.original_currency) order by e.at desc, e.id desc)
      from (
        select f.id::text as id, f.kind, f.at, f.amount, f.currency, f.original_amount, f.original_currency
        from feed_items f where f.source_id = r.source_id and f.customer_id = r.customer_id
        union all
        -- A payment keeps its own currency; an authorization that was never captured isn't one.
        select c.id, 'payment', c.created, c.captured, c.currency, c.captured, c.currency
        from (
          select h.id, h.created, h.currency, coalesce((h.raw ->> 'amount_captured')::bigint, h.amount) as captured
          from stripe_charges h where h.source_id = r.source_id and h.customer_id = r.customer_id and h.status = 'succeeded'
        ) c
        where c.captured > 0 and c.created is not null and c.currency is not null
      ) e), '[]'::jsonb))
  from customer_rows(p_ws) r
  where r.source_id = p_source and r.customer_id = p_customer
$fn$;

-- Cohorts ----------------------------------------------------------------------

create or replace function public.cohort_retention(p_ws uuid, p_months int default 12, p_today date default null)
returns table (cohort date, month int, customers int, start_mrr bigint, active int, mrr bigint, partial boolean)
language sql stable security invoker set search_path = public as $fn$
  with t as (
    select x.today, date_trunc('month', x.today::timestamp) as this_month
    from (select coalesce(p_today, (now() at time zone 'utc')::date) as today) x
  ), firsts as (
    select m.source_id, m.customer_id, date_trunc('month', m.day::timestamp) as cohort, m.mrr_after
    from mrr_movements m, t
    where m.workspace_id = p_ws and m.kind = 'new' and m.day <= t.today
      and m.day >= t.this_month - make_interval(months => least(greatest(coalesce(p_months, 12), 1), 36) - 1)
  ), sizes as (
    select f.cohort, count(*)::int as customers, sum(f.mrr_after)::bigint as start_mrr from firsts f group by f.cohort
  ), grid as (
    select s.*, (row_number() over (partition by s.cohort order by g.m) - 1)::int as k,
           least((g.m + interval '1 month')::date - 1, t.today) as at, (g.m + interval '1 month')::date - 1 > t.today as partial
    from sizes s, t, lateral generate_series(s.cohort, t.this_month, interval '1 month') g(m)
  )
  select g.cohort::date, g.k, g.customers, g.start_mrr, count(d.mrr)::int, coalesce(sum(d.mrr), 0)::bigint, g.partial
  from grid g
  join firsts f on f.cohort = g.cohort
  left join mrr_customer_days d on d.source_id = f.source_id and d.customer_id = f.customer_id and d.mrr > 0
    and d.from_day <= g.at and (d.to_day is null or d.to_day > g.at)
  group by g.cohort, g.k, g.customers, g.start_mrr, g.partial
  order by g.cohort, g.k
$fn$;

revoke all on function public.customer_rows(uuid) from public, anon;
revoke all on function public.customer_plans(uuid, text) from public, anon;
revoke all on function public.customer_list(uuid, text, text, text, int, int) from public, anon;
revoke all on function public.customer_profile(uuid, uuid, text) from public, anon;
revoke all on function public.cohort_retention(uuid, int, date) from public, anon;
grant execute on function public.customer_rows(uuid) to authenticated, service_role;
grant execute on function public.customer_plans(uuid, text) to authenticated, service_role;
grant execute on function public.customer_list(uuid, text, text, text, int, int) to authenticated, service_role;
grant execute on function public.customer_profile(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.cohort_retention(uuid, int, date) to authenticated, service_role;
