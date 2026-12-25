-- PulseARR migration 032: the public demo shows which channels bring customers who stay (docs/demo.md).
--
--   demo_read   030's, plus channel_quality (031_channel_quality.sql)

create or replace function public.demo_read(p_fn text, p_args jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  ws constant uuid := 'dec0de00-0000-4000-8000-000000000002';
  who constant text := '{"sub": "dec0de00-0000-4000-8000-000000000001", "role": "authenticated"}';
  a jsonb := coalesce(p_args, '{}');
  was_claims text := coalesce(current_setting('request.jwt.claims', true), '');
  was_sub text := coalesce(current_setting('request.jwt.claim.sub', true), '');
  d_from date := (a ->> 'p_from')::date;
  d_to date := (a ->> 'p_to')::date;
  site uuid := (a ->> 'p_site')::uuid;
  filters jsonb := nullif(a -> 'p_filters', 'null');
  answer jsonb;
begin
  -- For this call only: put back below, and rolled back with the transaction if anything fails.
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', who, true);
  if not coalesce(is_member(ws), false) then raise exception 'The demo isn''t ready yet' using errcode = 'P0002'; end if;

  case p_fn
    when 'overview' then
      answer := overview(ws, d_from, d_to, coalesce(a ->> 'p_interval', 'day'), site, filters);
    when 'breakdown' then
      select jsonb_agg(to_jsonb(t)) into answer from breakdown(ws, a ->> 'p_by', d_from, d_to, site, filters) t;
    when 'explore' then
      select jsonb_agg(to_jsonb(t)) into answer from explore(ws, a ->> 'p_by', d_from, d_to, site, filters) t;
    when 'explore_customers' then
      answer := explore_customers(ws, d_from, d_to, site, filters);
    when 'pages' then
      answer := pages(ws, d_from, d_to, site, filters);
    when 'page' then
      answer := page(ws, a ->> 'p_path', d_from, d_to, site, filters);
    when 'links' then
      answer := links(ws, d_from, d_to, site, filters);
    when 'on_now' then
      answer := on_now(ws, site);
    when 'busy_hours' then
      select jsonb_agg(to_jsonb(t)) into answer from busy_hours(ws, d_from, d_to, coalesce(a ->> 'p_tz', 'UTC'), site, filters) t;
    when 'channel_report' then
      select jsonb_agg(to_jsonb(t)) into answer from channel_report(ws, a ->> 'p_by', d_from, d_to, site) t;
    when 'channel_quality' then
      answer := channel_quality(ws, a ->> 'p_by', site);
    when 'visitor_list' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_list(ws, coalesce(a ->> 'p_show', 'all'), a ->> 'p_search', (a ->> 'p_before')::timestamptz,
        (a ->> 'p_before_id')::uuid, coalesce((a ->> 'p_limit')::int, 50), a ->> 'p_source', site) t;
    when 'visitor_profile' then
      answer := visitor_profile(ws, (a ->> 'p_id')::uuid);
    when 'visitor_journey' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_journey(ws, (a ->> 'p_id')::uuid, (a ->> 'p_before')::timestamptz, coalesce((a ->> 'p_limit')::int, 100)) t;
    when 'moment' then
      answer := moment(ws, (a ->> 'p_id')::uuid);
    when 'feed' then
      select jsonb_agg(to_jsonb(t)) into answer from feed(ws, (a ->> 'p_before')::timestamptz, coalesce((a ->> 'p_limit')::int, 50)) t;
    when 'metric_summary' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_summary(ws, d_from, d_to) t;
    when 'metric_series' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_series(ws, a ->> 'p_metric', d_from, d_to, a ->> 'p_interval') t;
    when 'metric_movements' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_movements(ws, a ->> 'p_metric', d_from, d_to) t;
    when 'metric_window' then
      answer := to_jsonb(metric_window(ws, a ->> 'p_metric', d_from, d_to));
    when 'customer_list' then
      answer := customer_list(ws, a ->> 'p_search', a ->> 'p_status', coalesce(a ->> 'p_sort', 'mrr'), (a ->> 'p_limit')::int);
    when 'customer_profile' then
      answer := customer_profile(ws, (a ->> 'p_source')::uuid, a ->> 'p_customer');
    when 'cohort_retention' then
      select jsonb_agg(to_jsonb(t)) into answer from cohort_retention(ws, coalesce((a ->> 'p_months')::int, 12)) t;
    when 'sources' then
      select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'account_id', s.account_id, 'account_name', s.account_name, 'livemode', s.livemode,
        'status', 'live', 'backfill', s.backfill, 'last_synced_at', s.last_synced_at, 'last_error', null, 'last_check', s.last_check, 'created_at', s.created_at)) into answer
      from sources s where s.workspace_id = ws;
    when 'sites' then
      -- No key: a real one would let anyone send visits to the demo.
      select jsonb_agg(jsonb_build_object('id', s.id, 'key', 'demo', 'domain', s.domain, 'last_event_at', s.last_event_at, 'limited_at', null, 'has_languages', s.has_languages)) into answer
      from sites s where s.workspace_id = ws;
    when 'workspaces' then
      select jsonb_agg(jsonb_build_object('currency', w.currency)) into answer from workspaces w where w.id = ws;
    else
      raise exception 'Not in the demo' using errcode = '22023';
  end case;

  perform set_config('request.jwt.claim.sub', was_sub, true);
  perform set_config('request.jwt.claims', was_claims, true);
  return case when answer is null and p_fn not in ('overview', 'visitor_profile', 'moment', 'metric_window', 'customer_profile', 'explore_customers', 'pages', 'page', 'links', 'on_now') then '[]'::jsonb else answer end;
end;
$fn$;

revoke all on function public.demo_read(text, jsonb) from public, anon, authenticated;
grant execute on function public.demo_read(text, jsonb) to service_role;
