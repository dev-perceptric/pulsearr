-- PulseARR migration 029: what the nightly check against Stripe found, and the weekly email (docs/analytics-plan.md, release 3).
--
--   sources.last_check                what the last nightly check found (runCheck in worker/stripe/sync.ts writes it):
--                                     {"at", "checked", "skipped", "found", "still", "off": [{"customer", "name", "ours", "stripe", "fixed"}]}
--                                     found: customers whose MRR differed; still: those the rebuild didn't fix; off: up to 50
--                                     Money is MRR in the workspace's currency, in minor units. Members read it.
--   workspace_members.weekly_email    whether this person gets the workspace's weekly email. On until they turn it off
--   set_weekly_email(p_ws, p_on)      the caller's own switch
--   weekly_report(p_ws, p_from)       server only: the numbers in the email about the 7 days from p_from. The same reads
--                                     as the screens, so the email and the app never disagree

alter table public.sources add column if not exists last_check jsonb;
grant select (last_check) on public.sources to authenticated;

alter table public.workspace_members add column if not exists weekly_email boolean not null default true;

create or replace function public.set_weekly_email(p_ws uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  update workspace_members set weekly_email = coalesce(p_on, true) where workspace_id = p_ws and user_id = auth.uid();
  if not found then raise exception 'Not allowed'; end if;
end;
$fn$;

create or replace function public.weekly_report(p_ws uuid, p_from date) returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  d_to constant date := p_from + 6;
  was_claims text := coalesce(current_setting('request.jwt.claims', true), '');
  was_sub text := coalesce(current_setting('request.jwt.claim.sub', true), '');
  who uuid := (select m.user_id from workspace_members m where m.workspace_id = p_ws and m.role = 'owner');
  seen jsonb;
  answer jsonb;
begin
  if who is null or p_from is null then return null; end if;
  -- The website's reads answer members only, so they're asked as the owner, for this call only (as in demo_read).
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true);
  seen := overview(p_ws, p_from, d_to, 'week');
  with left_week as (
    select g.*, row_number() over (order by g.amount, g.name) as place
    from (select coalesce(nullif(c.name, ''), nullif(c.email, ''), m.customer_id) as name, sum(m.amount) as amount
          from mrr_movements m left join stripe_customers c on c.source_id = m.source_id and c.id = m.customer_id
          where m.workspace_id = p_ws and m.day between p_from and d_to and m.kind = 'churn'
            and not exists (select 1 from mrr_customer_days d where d.source_id = m.source_id and d.customer_id = m.customer_id and d.mrr > 0
                            and d.from_day <= d_to and (d.to_day is null or d.to_day > d_to))
          group by m.source_id, m.customer_id, 1) g
  )
  select jsonb_build_object(
    'name', w.name,
    'currency', w.currency,
    'mrr', metric_window(p_ws, 'mrr', p_from, d_to),
    'mrr_before', metric_window(p_ws, 'mrr', p_from - 7, p_from - 1),
    'visitors', seen -> 'now' -> 'visitors',
    'visitors_before', seen -> 'before' -> 'visitors',
    'moves', (select coalesce(jsonb_object_agg(k.kind, jsonb_build_object('amount', k.amount, 'customers', k.n)), '{}')
      from (select m.kind, sum(m.amount) as amount, count(distinct (m.source_id, m.customer_id)) as n
            from mrr_movements m where m.workspace_id = p_ws and m.day between p_from and d_to group by m.kind) k),
    -- Whoever canceled and was back by the end of the week hasn't left.
    'left', (select coalesce(jsonb_agg(jsonb_build_object('name', l.name, 'amount', l.amount) order by l.amount, l.name) filter (where l.place <= 5), '[]')
      from left_week l),
    'left_total', (select count(*) from left_week),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('label', b.label, 'known', b.known, 'visitors', b.visitors, 'customers', b.customers, 'new_mrr', b.new_mrr)
        order by b.new_mrr desc, b.known desc, b.label), '[]')
      from breakdown(p_ws, 'source', p_from, d_to) b where b.customers > 0))
    into answer
  from workspaces w where w.id = p_ws;
  perform set_config('request.jwt.claim.sub', was_sub, true);
  perform set_config('request.jwt.claims', was_claims, true);
  return answer;
end;
$fn$;

revoke all on function public.set_weekly_email(uuid, boolean) from public, anon;
revoke all on function public.weekly_report(uuid, date) from public, anon, authenticated;
grant execute on function public.set_weekly_email(uuid, boolean) to authenticated, service_role;
grant execute on function public.weekly_report(uuid, date) to service_role;
