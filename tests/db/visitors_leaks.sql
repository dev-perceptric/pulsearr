-- Leak tests for website visitors (011_visitors.sql to 013_breakdowns.sql, 020_explore.sql, 023_pages.sql). Ann owns Acme, Max is a member there; Cat owns Other. Each
-- workspace has one row in every table. Ann reads only Acme's rows, writes nothing directly, can't run the server's
-- functions, and every read function gives her nothing for Other. Max can't add or delete. anon gets nothing.
\set ON_ERROR_STOP on
set client_min_messages = warning;
\o /dev/null

create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'VISITORS LEAK TEST FAILED: %', what; end if;
end $$;
create function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when uid = '' then '' else json_build_object('sub', uid, 'role', 'authenticated')::text end, false);
end $$;
create function pg_temp.err(q text) returns text language plpgsql as $$
begin
  execute q;
  return null;
exception when others then
  return sqlerrm;
end $$;
create function pg_temp.count(t text, cond text default 'true') returns bigint language plpgsql as $$
declare n bigint;
begin
  execute format('select count(*) from public.%I where %s', t, cond) into n;
  return n;
end $$;

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'ann@acme.com'),
  ('a0000000-0000-0000-0000-000000000002', 'max@acme.com'),
  ('c0000000-0000-0000-0000-000000000001', 'cat@other.com');
insert into workspaces (id, name) values ('11111111-0000-0000-0000-000000000001', 'Acme'), ('22222222-0000-0000-0000-000000000001', 'Other');
insert into workspace_members (workspace_id, user_id, role, email) values
  ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'owner', 'ann@acme.com'),
  ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'member', 'max@acme.com'),
  ('22222222-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'owner', 'cat@other.com');

create function pg_temp.fill(ws uuid, n text) returns void language plpgsql as $$
declare
  site uuid := (n || '0000000-0000-4000-8000-0000000000a1')::uuid;
  person uuid := (n || '0000000-0000-4000-8000-0000000000b1')::uuid;
  visitor uuid := (n || '0000000-0000-4000-8000-0000000000c1')::uuid;
  src uuid := (n || '0000000-0000-4000-8000-0000000000d1')::uuid;
begin
  insert into sites (id, workspace_id, key, domain) values (site, ws, 'pa_' || repeat(n, 32), 'site' || n || '.com');
  insert into site_people (id, site_id, workspace_id, user_id, email) values (person, site, ws, 'u' || n, n || '@x.co');
  insert into site_visitors (id, site_id, workspace_id, vid, person_id, first_channel, first_source, first_landing, last_channel, last_source)
  values (visitor, site, ws, visitor, person, 'Direct', 'Direct', '/', 'Direct', 'Direct');
  insert into site_events (site_id, workspace_id, visitor_id, eid, sid, kind, path) values (site, ws, visitor, visitor, visitor, 'pageview', '/');
  insert into site_visitor_days (visitor_id, day, site_id, workspace_id) values (visitor, current_date, site, ws);
  insert into sources (id, workspace_id, kind, account_id, status) values (src, ws, 'stripe_key', 'acct_' || n, 'live');
  insert into stripe_customers (source_id, workspace_id, id, email, raw) values (src, ws, 'cus_' || n, n || '@x.co', '{}');
  insert into site_customers (source_id, customer_id, workspace_id, visitor_id, person_id, method, attributed) values (src, 'cus_' || n, ws, visitor, person, 'email', true);
  insert into saved_views (id, workspace_id, name, query) values (visitor, ws, 'View ' || n, '');
end $$;
select pg_temp.fill('11111111-0000-0000-0000-000000000001', '1');
select pg_temp.fill('22222222-0000-0000-0000-000000000001', '2');

do $$
declare
  t text;
  tables text[] := array['sites', 'site_people', 'site_visitors', 'site_events', 'site_visitor_days', 'site_customers', 'saved_views'];
  other text := '22222222-0000-0000-0000-000000000001';
  acme text := '11111111-0000-0000-0000-000000000001';
  q text;
begin
  -- A visitor can't be tied to another workspace's site.
  perform pg_temp.check(pg_temp.err($q$insert into site_people (site_id, workspace_id, user_id) values ('10000000-0000-4000-8000-0000000000a1', '22222222-0000-0000-0000-000000000001', 'x')$q$) is not null, 'a person on another workspace''s site');

  set role anon;
  perform pg_temp.as_user('');
  foreach t in array tables loop perform pg_temp.check(pg_temp.err(format('select 1 from public.%I', t)) like 'permission denied%', 'anon reads ' || t); end loop;
  foreach q in array array['create_site(%L, ''a.com'')', 'delete_visitor(%L, gen_random_uuid())', 'channel_report(%L, ''channel'', current_date, current_date)', 'channel_quality(%L, ''channel'')', 'visitor_list(%L)', 'visitor_profile(%L, gen_random_uuid())', 'visitor_journey(%L, gen_random_uuid())', 'set_goal(%L, 1)', 'overview(%L, current_date, current_date)', 'moment(%L, gen_random_uuid())', 'breakdown(%L, ''country'', current_date, current_date)', 'explore(%L, ''country'', current_date, current_date)', 'explore_customers(%L, current_date, current_date)', 'save_view(%L, gen_random_uuid(), ''v'', '''')', 'pages(%L, current_date, current_date)', 'page(%L, ''/'', current_date, current_date)', 'links(%L, current_date, current_date)', 'on_now(%L)', 'busy_hours(%L, current_date, current_date)'] loop
    perform pg_temp.check(pg_temp.err('select public.' || format(q, acme)) like 'permission denied%', 'anon runs ' || q);
  end loop;

  set role authenticated;
  perform pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
  foreach t in array tables loop
    perform pg_temp.check(pg_temp.count(t) = 1 and pg_temp.count(t, format('workspace_id = %L', acme)) = 1, 'Ann reads only Acme''s ' || t);
    perform pg_temp.check(pg_temp.err(format('delete from public.%I', t)) like 'permission denied%', 'Ann deletes from ' || t);
    perform pg_temp.check(pg_temp.err(format('update public.%I set workspace_id = workspace_id', t)) like 'permission denied%', 'Ann updates ' || t);
    perform pg_temp.check(pg_temp.err(format('insert into public.%I default values', t)) like 'permission denied%', 'Ann inserts into ' || t);
  end loop;
  foreach q in array array['collect(''pa_x'', ''a.com'', ''ip'', ''{}'')', 'link_customer(gen_random_uuid(), ''cus_1'')', 'link_visitor(gen_random_uuid())', 'prune_visits(1)', 'collect_time(''pa_x'', ''a.com'', ''ip'', ''{}'')', 'page_buyers(gen_random_uuid(), current_date, current_date, null, ''{}'')'] loop
    perform pg_temp.check(pg_temp.err('select public.' || q) like 'permission denied%', 'Ann runs ' || q);
  end loop;
  perform pg_temp.check((select count(*) from visitor_list(acme::uuid)) = 1, 'Ann lists Acme''s visitors');
  perform pg_temp.check((select count(*) from visitor_list(other::uuid)) = 0, 'Ann lists Other''s visitors');
  perform pg_temp.check((select count(*) from channel_report(acme::uuid, 'channel', current_date, current_date)) = 1, 'Ann reads Acme''s channels');
  perform pg_temp.check((select count(*) from channel_report(other::uuid, 'channel', current_date, current_date)) = 0, 'Ann reads Other''s channels');
  perform pg_temp.check(channel_quality(acme::uuid, 'channel') is not null and channel_quality(other::uuid, 'channel') is null, 'Ann reads who stays in Other');
  perform pg_temp.check(channel_quality(acme::uuid, 'channel', '20000000-0000-4000-8000-0000000000a1') = '[]', 'Ann reads who stays on Other''s site through Acme');
  perform pg_temp.check((overview(acme::uuid, current_date, current_date) #>> '{now,visitors}') = '1', 'Ann reads Acme''s overview');
  perform pg_temp.check(overview(other::uuid, current_date, current_date) is null, 'Ann reads Other''s overview');
  perform pg_temp.check((select sum(visitors) from breakdown(acme::uuid, 'device', current_date, current_date)) = 1, 'Ann reads Acme''s breakdown');
  perform pg_temp.check((select count(*) from breakdown(other::uuid, 'device', current_date, current_date)) = 0, 'Ann reads Other''s breakdown');
  perform pg_temp.check((select count(*) from breakdown(acme::uuid, 'device', current_date, current_date, '20000000-0000-4000-8000-0000000000a1')) = 0, 'Ann reads Other''s devices through Acme');
  perform pg_temp.check((select sum(visitors) from explore(acme::uuid, 'device', current_date, current_date)) = 1, 'Ann explores Acme');
  perform pg_temp.check((select count(*) from explore(other::uuid, 'device', current_date, current_date)) = 0, 'Ann explores Other');
  perform pg_temp.check((select count(*) from explore(acme::uuid, 'device', current_date, current_date, '20000000-0000-4000-8000-0000000000a1')) = 0, 'Ann explores Other''s site through Acme');
  perform pg_temp.check(explore_customers(other::uuid, current_date, current_date) is null, 'Ann reads Other''s new customers');
  perform pg_temp.check(pages(acme::uuid, current_date, current_date) ->> 'views' = '1' and page(acme::uuid, '/', current_date, current_date) ->> 'views' = '1', 'Ann reads Acme''s pages');
  perform pg_temp.check(pages(other::uuid, current_date, current_date) is null and page(other::uuid, '/', current_date, current_date) is null, 'Ann reads Other''s pages');
  perform pg_temp.check(pages(acme::uuid, current_date, current_date, '20000000-0000-4000-8000-0000000000a1') ->> 'views' = '0', 'Ann reads Other''s pages through Acme');
  perform pg_temp.check(on_now(acme::uuid) ->> 'total' = '1' and on_now(other::uuid) is null and on_now(acme::uuid, '20000000-0000-4000-8000-0000000000a1') ->> 'total' = '0', 'Ann sees who is on Other now');
  perform pg_temp.check(links(acme::uuid, current_date, current_date) is not null and links(other::uuid, current_date, current_date) is null, 'Ann reads Other''s links');
  perform pg_temp.check((select count(*) from busy_hours(other::uuid, current_date, current_date)) = 0, 'Ann reads Other''s hours');
  perform pg_temp.check(pg_temp.err(format('select save_view(%L, gen_random_uuid(), ''v'', '''')', other)) = 'Not allowed', 'Ann saves a view in Other');
  perform pg_temp.check((overview(acme::uuid, current_date, current_date, 'day', '20000000-0000-4000-8000-0000000000a1') #>> '{now,visitors}') is null, 'Ann reads Other''s site through Acme');
  perform pg_temp.check((select count(*) from channel_report(acme::uuid, 'channel', current_date, current_date, '20000000-0000-4000-8000-0000000000a1')) = 0, 'Ann reads Other''s channels through Acme');
  perform pg_temp.check((select count(*) from visitor_list(p_ws => acme::uuid, p_site => '20000000-0000-4000-8000-0000000000a1')) = 0, 'Ann lists Other''s visitors through Acme');
  perform pg_temp.check(pg_temp.err(format('select set_goal(%L, 1)', other)) = 'Not allowed', 'Ann sets Other''s goal');
  -- Other's ids, asked through her own workspace and through theirs.
  foreach q in array array['20000000-0000-4000-8000-0000000000b1', '20000000-0000-4000-8000-0000000000c1'] loop
    perform pg_temp.check(visitor_profile(acme::uuid, q::uuid) is null and visitor_profile(other::uuid, q::uuid) is null, 'Ann opens Other''s visitor');
    perform pg_temp.check((select count(*) from visitor_journey(acme::uuid, q::uuid)) + (select count(*) from visitor_journey(other::uuid, q::uuid)) = 0, 'Ann reads Other''s journey');
    perform delete_visitor(acme::uuid, q::uuid);
    perform pg_temp.check(pg_temp.err(format('select delete_visitor(%L, %L)', other, q)) = 'Not allowed', 'Ann deletes Other''s visitor');
  end loop;
  perform pg_temp.check(pg_temp.err(format('select create_site(%L, ''a.com'')', other)) = 'Not allowed', 'Ann adds a site to Other');
  perform pg_temp.check(pg_temp.err('select delete_site(''20000000-0000-4000-8000-0000000000a1'')') = 'Not allowed', 'Ann deletes Other''s site');

  -- Max is a member: reads, never changes.
  perform pg_temp.as_user('a0000000-0000-0000-0000-000000000002');
  perform pg_temp.check(pg_temp.count('site_visitors') = 1, 'Max reads');
  perform pg_temp.check(pg_temp.err(format('select create_site(%L, ''a.com'')', acme)) = 'Not allowed', 'Max adds a site');
  perform pg_temp.check(pg_temp.err('select delete_site(''10000000-0000-4000-8000-0000000000a1'')') = 'Not allowed', 'Max deletes a site');
  perform pg_temp.check(pg_temp.err(format('select delete_visitor(%L, ''10000000-0000-4000-8000-0000000000c1'')', acme)) = 'Not allowed', 'Max deletes a visitor');

  -- Addresses as people paste them.
  perform pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
  perform create_site(acme::uuid, ' https://WWW.Example.com/pricing?x=1 ');
  perform pg_temp.check(pg_temp.count('sites', 'domain = ''example.com''') = 1, 'a pasted address becomes its domain');
  perform pg_temp.check(pg_temp.err(format('select create_site(%L, ''example.com'')', acme)) = 'This website is already added', 'the same site twice');
  foreach q in array array['', 'localhost', 'a b.com', '-a.com', '10.0.0.1', 'com'] loop
    perform pg_temp.check(pg_temp.err(format('select create_site(%L, %L)', acme, q)) = 'Use a website address like example.com', 'not a website: ' || q);
  end loop;

  reset role;
  foreach t in array tables loop perform pg_temp.check(pg_temp.count(t, format('workspace_id = %L', other)) = 1, 'Other still has its ' || t); end loop;
  delete from sources where id = '10000000-0000-4000-8000-0000000000d1';
  perform pg_temp.check(pg_temp.count('site_customers') = 1 and pg_temp.count('site_visitors') = 2, 'disconnecting Stripe drops its matches and keeps the visitors');
  delete from workspaces where id = other::uuid;
  foreach t in array tables loop perform pg_temp.check(pg_temp.count(t, format('workspace_id = %L', other)) = 0, 'a deleted workspace leaves ' || t); end loop;
end $$;
