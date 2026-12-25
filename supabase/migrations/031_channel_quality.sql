-- PulseARR migration 031: which channels bring customers who stay (docs/m7-visitors.md, section 5).
--
--   channel_quality(p_ws, p_by, p_site, p_today)   everyone who ever started paying, by where they first came from:
--     [{"label", "known", "customers", "after": {"3": {"old", "kept", "start_mrr", "mrr", "earned"}, ...}}]
--     `after` has 1, 3, 6 and 12 months, each counted from the customer's own first day. Only customers who started
--     that long ago are in it, so a young channel is never marked down for customers who haven't had the time:
--       old        how many started that long ago
--       kept       how many of them were paying that many months in
--       start_mrr  what they paid at first, and mrr what they paid that many months in
--       earned     their MRR added up over those months, by the day
--     known is false for customers nobody saw arrive. One answer, so the API's 1,000 rows never cut it short.

create or replace function public.channel_quality(p_ws uuid, p_by text, p_site uuid default null, p_today date default null) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  today constant date := coalesce(p_today, (now() at time zone 'utc')::date);
begin
  if p_by is null or p_by not in ('channel', 'source', 'campaign', 'landing') then raise exception 'Pick channel, source, campaign or landing'; end if;
  if not coalesce(is_member(p_ws), false) then return null; end if;
  return (
    with first as (
      select distinct on (m.source_id, m.customer_id) m.source_id, m.customer_id, m.day, m.mrr_after as mrr
      from mrr_movements m where m.workspace_id = p_ws and m.kind = 'new' and m.day <= today
      order by m.source_id, m.customer_id, m.day, m.at, m.id
    ),
    who as materialized (
      select f.*, v.id is not null as ok,
             case p_by when 'channel' then v.first_channel when 'source' then v.first_source when 'campaign' then v.first_campaign else v.first_landing end as l
      from first f
      left join site_customers c on c.source_id = f.source_id and c.customer_id = f.customer_id and c.attributed
      left join site_visitors v on v.id = c.visitor_id and v.workspace_id = p_ws and (p_site is null or v.site_id = p_site)
      where p_site is null or v.id is not null
    ),
    aged as (
      select w.l, w.ok, n.n, w.mrr as start_mrr, d.mrr, d.days * n.n / (t.till - w.day) as earned
      from who w
      cross join (values (1), (3), (6), (12)) n(n)
      cross join lateral (select (w.day + make_interval(months => n.n))::date as till) t
      cross join lateral (
        select coalesce(sum(x.mrr) filter (where x.from_day <= t.till and (x.to_day is null or x.to_day > t.till)), 0) as mrr,
               coalesce(sum(x.mrr::numeric * greatest(least(coalesce(x.to_day, t.till), t.till) - greatest(x.from_day, w.day), 0)), 0) as days
        from mrr_customer_days x where x.source_id = w.source_id and x.customer_id = w.customer_id and x.from_day <= t.till
      ) d
      where t.till <= today
    ),
    ages as (
      select a.l, a.ok, a.n, count(*) as old, count(*) filter (where a.mrr > 0) as kept, sum(a.start_mrr) as start_mrr, sum(a.mrr) as mrr, round(sum(a.earned)) as earned
      from aged a group by a.l, a.ok, a.n
    ),
    sizes as (select w.l, w.ok, count(*) as customers from who w group by w.l, w.ok)
    select coalesce(jsonb_agg(jsonb_build_object('label', s.l, 'known', s.ok, 'customers', s.customers, 'after', coalesce((
        select jsonb_object_agg(a.n, jsonb_build_object('old', a.old, 'kept', a.kept, 'start_mrr', a.start_mrr, 'mrr', a.mrr, 'earned', a.earned))
        from ages a where a.l is not distinct from s.l and a.ok = s.ok), '{}')) order by s.ok desc, s.customers desc, s.l nulls last), '[]')
    from sizes s);
end;
$fn$;

revoke all on function public.channel_quality(uuid, text, uuid, date) from public, anon;
grant execute on function public.channel_quality(uuid, text, uuid, date) to authenticated, service_role;
