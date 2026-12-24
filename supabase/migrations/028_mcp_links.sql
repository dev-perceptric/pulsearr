-- PulseARR migration 028: AI apps can read the links that lead off the website (docs/mcp.md).
--
--   mcp_read   025's, plus links (026_links.sql)

create or replace function public.mcp_read(p_token text, p_fn text, p_args jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public set jit = off as $fn$
declare
  ws uuid;
  who uuid;
  a jsonb := coalesce(p_args, '{}');
  was_claims text := coalesce(current_setting('request.jwt.claims', true), '');
  was_sub text := coalesce(current_setting('request.jwt.claim.sub', true), '');
  d_from date := (a ->> 'p_from')::date;
  d_to date := (a ->> 'p_to')::date;
  site uuid;
  filters jsonb := nullif(a -> 'p_filters', 'null');
  answer jsonb;
begin
  select g.workspace_id, g.user_id into ws, who from mcp_tokens t join mcp_grants g on g.id = t.grant_id
  where t.hash = p_token and t.kind = 'access' and t.expires_at > now();
  if not found then raise exception 'Not allowed'; end if;

  -- For this call only, as that person: put back below, and rolled back with the transaction if anything fails.
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true);
  -- Some reads lean on row level security, which this function is past, so this check is the one that counts.
  if not coalesce(is_member(ws), false) then raise exception 'Not allowed'; end if;
  if plan_state(ws) = 'ended' then raise exception 'This workspace''s trial has ended. Pick a plan in PulseARR to keep asking.'; end if;
  if a ->> 'p_website' is not null then
    select s.id into site from sites s where s.workspace_id = ws and s.domain = lower(a ->> 'p_website');
    if not found then raise exception 'That website isn''t in this workspace'; end if;
  end if;

  case p_fn
    when 'workspace' then
      select jsonb_build_object('name', w.name, 'currency', w.currency, 'new_mrr_goal', w.new_mrr_goal,
        'websites', (select coalesce(jsonb_agg(jsonb_build_object('domain', s.domain, 'last_event_at', s.last_event_at) order by s.created_at), '[]') from sites s where s.workspace_id = ws),
        'stripe_accounts', (select coalesce(jsonb_agg(jsonb_build_object('name', s.account_name, 'status', s.status, 'test_mode', not s.livemode, 'last_synced_at', s.last_synced_at) order by s.created_at), '[]')
          from sources s where s.workspace_id = ws and s.status <> 'disconnected')) into answer
      from workspaces w where w.id = ws;
    when 'metric_summary' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_summary(ws, d_from, d_to) t;
    when 'metric_series' then
      select jsonb_agg(to_jsonb(t)) into answer from metric_series(ws, a ->> 'p_metric', d_from, d_to, a ->> 'p_interval') t;
    when 'metric_movements' then
      select jsonb_agg(to_jsonb(t)) into answer from (select * from metric_movements(ws, a ->> 'p_metric', d_from, d_to) limit 201) t;
    when 'overview' then
      answer := overview(ws, d_from, d_to, coalesce(a ->> 'p_interval', 'day'), site, filters) - 'newest';
    when 'breakdown' then
      select jsonb_agg(to_jsonb(t)) into answer from (select * from explore(ws, a ->> 'p_by', d_from, d_to, site, filters) limit 201) t;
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
    when 'visitor_list' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_list(ws, coalesce(a ->> 'p_show', 'all'), a ->> 'p_search', (a ->> 'p_before')::timestamptz,
        (a ->> 'p_before_id')::uuid, (a ->> 'p_limit')::int, a ->> 'p_source', site) t;
    when 'visitor_profile' then
      answer := visitor_profile(ws, (a ->> 'p_id')::uuid) - 'company';
    when 'visitor_journey' then
      select jsonb_agg(to_jsonb(t)) into answer from visitor_journey(ws, (a ->> 'p_id')::uuid, null, 100) t;
    when 'feed' then
      select jsonb_agg(to_jsonb(t)) into answer from feed(ws, (a ->> 'p_before')::timestamptz, (a ->> 'p_limit')::int) t;
    else
      raise exception 'Unknown read' using errcode = '22023';
  end case;

  perform set_config('request.jwt.claim.sub', was_sub, true);
  perform set_config('request.jwt.claims', was_claims, true);
  return case when answer is null and p_fn not in ('overview', 'visitor_profile') then '[]'::jsonb else answer end;
end;
$fn$;
