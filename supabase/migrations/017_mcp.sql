-- PulseARR migration 017: the MCP server (docs/mcp.md). People connect an AI app such as Claude or ChatGPT to one
-- workspace, and it can then read that workspace's numbers. It can't change anything.
--
--   mcp_clients   an AI app that registered itself, with the addresses it may be sent back to
--   mcp_grants    one connection: this person let this app read this workspace
--   mcp_tokens    a connection's sign-in codes and tokens, kept only as SHA-256 hashes
--
-- Server only:
--   mcp_register(p_name, p_uris)                 a new app, returns its id
--   mcp_client(p_client)                         its name and addresses, or null
--   mcp_allow(p_client, p_user, p_ws, ...)       the person said yes: makes the connection and its one-time code
--   mcp_exchange(p_client, p_code, ...)          the code for the first tokens. A code used twice ends the connection
--   mcp_refresh(p_client, p_refresh, ...)        new tokens for old. A refresh token used again a minute later ends the
--                                                connection, since two people then hold it; within the minute it's a retry
--   mcp_revoke(p_token)                          the app signed itself out
--   mcp_session(p_token)                         whose connection a token is, or null
--   mcp_read(p_token, p_fn, p_args)              one of the reads named in the case below
-- For the person:
--   mcp_apps(p_ws)                               connected apps: your own, or everyone's for an owner or admin
--   mcp_disconnect(p_id)                         ends one
--
-- Being in the workspace is checked on every call, so someone who leaves loses it at once. mcp_read takes the workspace
-- from the connection and never from the caller, and nothing is built from text. Companies are left out: their names come
-- from a supplier who doesn't let them be passed on.

create table if not exists public.mcp_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  redirect_uris text[] not null check (cardinality(redirect_uris) between 1 and 10),
  created_at timestamptz not null default now()
);
create table if not exists public.mcp_grants (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.mcp_clients (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists mcp_grants_workspace on public.mcp_grants (workspace_id);
create index if not exists mcp_grants_user on public.mcp_grants (user_id);
create index if not exists mcp_grants_client on public.mcp_grants (client_id);
create table if not exists public.mcp_tokens (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'),
  grant_id uuid not null references public.mcp_grants (id) on delete cascade,
  kind text not null check (kind in ('code', 'access', 'refresh')),
  expires_at timestamptz not null,
  used_at timestamptz,
  -- A code's own: the PKCE challenge and the address it was sent to.
  challenge text,
  redirect_uri text
);
create index if not exists mcp_tokens_grant on public.mcp_tokens (grant_id);
create index if not exists mcp_tokens_expires on public.mcp_tokens (expires_at);

alter table public.mcp_clients enable row level security;
alter table public.mcp_grants enable row level security;
alter table public.mcp_tokens enable row level security;
revoke all on public.mcp_clients, public.mcp_grants, public.mcp_tokens from public, anon, authenticated;

create or replace function public.mcp_register(p_name text, p_uris text[]) returns uuid
language plpgsql security definer set search_path = public as $fn$
declare
  v uuid;
begin
  -- Apps nobody connected in 90 days. One that comes back registers again.
  delete from mcp_clients c where c.created_at < now() - interval '90 days' and not exists (select 1 from mcp_grants g where g.client_id = c.id);
  insert into mcp_clients (name, redirect_uris) values (p_name, p_uris) returning id into v;
  return v;
end;
$fn$;

create or replace function public.mcp_client(p_client uuid) returns jsonb
language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object('id', c.id, 'name', c.name, 'redirect_uris', c.redirect_uris) from mcp_clients c where c.id = p_client;
$fn$;

create or replace function public.mcp_allow(p_client uuid, p_user uuid, p_ws uuid, p_code text, p_challenge text, p_uri text) returns void
language plpgsql security definer set search_path = public as $fn$
declare
  v uuid;
begin
  if not exists (select 1 from workspace_members m where m.workspace_id = p_ws and m.user_id = p_user) then raise exception 'Not allowed'; end if;
  -- Tokens past their time, and connections with none left.
  delete from mcp_tokens t where t.expires_at < now();
  delete from mcp_grants g where g.created_at < now() - interval '1 hour' and not exists (select 1 from mcp_tokens t where t.grant_id = g.id);
  insert into mcp_grants (client_id, user_id, workspace_id) values (p_client, p_user, p_ws) returning id into v;
  insert into mcp_tokens (hash, grant_id, kind, expires_at, challenge, redirect_uri) values (p_code, v, 'code', now() + interval '5 minutes', p_challenge, p_uri);
end;
$fn$;

/* New tokens for a connection: an hour to read with, and 60 days to come back in. */
create or replace function public.mcp_issue(p_grant uuid, p_access text, p_refresh text) returns void
language sql security definer set search_path = public as $fn$
  insert into mcp_tokens (hash, grant_id, kind, expires_at) values
    (p_access, p_grant, 'access', now() + interval '1 hour'),
    (p_refresh, p_grant, 'refresh', now() + interval '60 days');
$fn$;

create or replace function public.mcp_exchange(p_client uuid, p_code text, p_challenge text, p_uri text, p_access text, p_refresh text) returns boolean
language plpgsql security definer set search_path = public as $fn$
declare
  t record;
begin
  select k.* into t from mcp_tokens k join mcp_grants g on g.id = k.grant_id where k.hash = p_code and k.kind = 'code' and g.client_id = p_client for update of k;
  if not found then return false; end if;
  if t.used_at is not null then
    delete from mcp_grants g where g.id = t.grant_id;
    return false;
  end if;
  if t.expires_at < now() or t.challenge is distinct from p_challenge or t.redirect_uri is distinct from p_uri then return false; end if;
  -- Kept until it expires, so a second use is seen.
  update mcp_tokens k set used_at = now() where k.hash = p_code;
  perform mcp_issue(t.grant_id, p_access, p_refresh);
  return true;
end;
$fn$;

create or replace function public.mcp_refresh(p_client uuid, p_refresh text, p_access text, p_next text) returns boolean
language plpgsql security definer set search_path = public as $fn$
declare
  t record;
begin
  select k.* into t from mcp_tokens k join mcp_grants g on g.id = k.grant_id where k.hash = p_refresh and k.kind = 'refresh' and g.client_id = p_client for update of k;
  if not found or t.expires_at < now() then return false; end if;
  if t.used_at < now() - interval '1 minute' then
    delete from mcp_grants g where g.id = t.grant_id;
    return false;
  end if;
  if not exists (select 1 from mcp_grants g join workspace_members m on m.workspace_id = g.workspace_id and m.user_id = g.user_id where g.id = t.grant_id) then
    delete from mcp_grants g where g.id = t.grant_id;
    return false;
  end if;
  -- A used one is kept a week, so a copy that turns up later is seen.
  update mcp_tokens k set used_at = coalesce(k.used_at, now()), expires_at = least(k.expires_at, now() + interval '7 days') where k.hash = p_refresh;
  delete from mcp_tokens k where k.grant_id = t.grant_id and k.expires_at < now();
  perform mcp_issue(t.grant_id, p_access, p_next);
  return true;
end;
$fn$;

create or replace function public.mcp_revoke(p_token text) returns void
language sql security definer set search_path = public as $fn$
  delete from mcp_grants g using mcp_tokens t where t.hash = p_token and t.kind <> 'code' and g.id = t.grant_id;
$fn$;

create or replace function public.mcp_session(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  v record;
begin
  select g.id, g.last_used_at, t.expires_at, c.id as client, w.name, w.currency into v
  from mcp_tokens t join mcp_grants g on g.id = t.grant_id join mcp_clients c on c.id = g.client_id join workspaces w on w.id = g.workspace_id
  join workspace_members m on m.workspace_id = g.workspace_id and m.user_id = g.user_id
  where t.hash = p_token and t.kind = 'access' and t.expires_at > now();
  if not found then return null; end if;
  if v.last_used_at is null or v.last_used_at < now() - interval '1 minute' then update mcp_grants set last_used_at = now() where id = v.id; end if;
  return jsonb_build_object('id', v.id, 'client', v.client, 'expires_at', extract(epoch from v.expires_at)::bigint, 'workspace', v.name, 'currency', v.currency);
end;
$fn$;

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
      select jsonb_agg(to_jsonb(t)) into answer from (select * from breakdown(ws, a ->> 'p_by', d_from, d_to, site, filters) limit 201) t;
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

create or replace function public.mcp_apps(p_ws uuid) returns table (id uuid, name text, email text, mine boolean, created_at timestamptz, last_used_at timestamptz)
language sql stable security definer set search_path = public as $fn$
  select g.id, c.name, m.email, g.user_id = auth.uid(), g.created_at, g.last_used_at
  from mcp_grants g join mcp_clients c on c.id = g.client_id join workspace_members m on m.workspace_id = g.workspace_id and m.user_id = g.user_id
  where g.workspace_id = p_ws and is_member(p_ws) and (g.user_id = auth.uid() or is_admin(p_ws))
    and exists (select 1 from mcp_tokens t where t.grant_id = g.id and t.kind = 'refresh' and t.expires_at > now())
  order by g.created_at desc, g.id;
$fn$;

create or replace function public.mcp_disconnect(p_id uuid) returns void
language plpgsql security definer set search_path = public as $fn$
begin
  -- Gone already is fine: that's what they wanted.
  if exists (select 1 from mcp_grants g where g.id = p_id and g.user_id is distinct from auth.uid() and not coalesce(is_admin(g.workspace_id), false)) then raise exception 'Not allowed'; end if;
  delete from mcp_grants g where g.id = p_id;
end;
$fn$;

revoke all on function public.mcp_register(text, text[]) from public, anon, authenticated;
revoke all on function public.mcp_client(uuid) from public, anon, authenticated;
revoke all on function public.mcp_allow(uuid, uuid, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.mcp_issue(uuid, text, text) from public, anon, authenticated;
revoke all on function public.mcp_exchange(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.mcp_refresh(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.mcp_revoke(text) from public, anon, authenticated;
revoke all on function public.mcp_session(text) from public, anon, authenticated;
revoke all on function public.mcp_read(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.mcp_apps(uuid) from public, anon;
revoke all on function public.mcp_disconnect(uuid) from public, anon;
grant execute on function public.mcp_register(text, text[]) to service_role;
grant execute on function public.mcp_client(uuid) to service_role;
grant execute on function public.mcp_allow(uuid, uuid, uuid, text, text, text) to service_role;
grant execute on function public.mcp_exchange(uuid, text, text, text, text, text) to service_role;
grant execute on function public.mcp_refresh(uuid, text, text, text) to service_role;
grant execute on function public.mcp_revoke(text) to service_role;
grant execute on function public.mcp_session(text) to service_role;
grant execute on function public.mcp_read(text, text, jsonb) to service_role;
grant execute on function public.mcp_apps(uuid) to authenticated, service_role;
grant execute on function public.mcp_disconnect(uuid) to authenticated, service_role;
