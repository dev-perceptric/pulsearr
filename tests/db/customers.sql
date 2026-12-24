-- Customers and cohorts (018_customers.sql) against answers worked out by hand, and the leak checks: Ann owns
-- Acme, Bo is only a member of it, Cat owns Other and gets nothing of Acme's.
--
-- Acme, MRR in cents:
--   cus_a  Alpha    new Jan 10 +3000, expansion Feb 5 +1000 (4000), still
--   cus_b  Beta     new Jan 20 +1000, churn Jan 28; reactivation Mar 3 +2000 (2000), still; its card is past due
--   cus_c  Gamma    new Feb 2 +5000, churn Mar 1
--   cus_d  Delta    on trial, never paid
--   cus_e           no name, no subscription
--   cus_f  100%_Off a live subscription on a 100% coupon
--   cus_g           deleted in Stripe, never paid (left out)
--   cus_h  Eta      new Mar 5 +700, churn Mar 9, a paused subscription
\set ON_ERROR_STOP on
set client_min_messages = warning;
\o /dev/null

create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'CUSTOMERS TEST FAILED: %', what; end if;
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

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'ann@acme.com'), ('b0000000-0000-0000-0000-000000000001', 'bo@acme.com'), ('c0000000-0000-0000-0000-000000000001', 'cat@other.com');
insert into workspaces (id, name) values ('11111111-0000-0000-0000-000000000001', 'Acme'), ('22222222-0000-0000-0000-000000000001', 'Other');
insert into workspace_members (workspace_id, user_id, role, email) values
  ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'owner', 'ann@acme.com'),
  ('11111111-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'member', 'bo@acme.com'),
  ('22222222-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'owner', 'cat@other.com');
insert into sources (id, workspace_id, kind, account_id, status) values
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'stripe_app', 'acct_acme', 'live'),
  ('2b000000-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', 'stripe_app', 'acct_other', 'live');

create function pg_temp.cust(id text, name text, email text, gone boolean default false) returns void language sql as $$
  insert into stripe_customers (source_id, workspace_id, id, name, email, created, deleted, raw)
  values ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', id, name, email, '2026-01-01', gone, '{}')
$$;
select pg_temp.cust('cus_a', 'Alpha', 'a@alpha.example'), pg_temp.cust('cus_b', 'Beta', 'b@beta.example'), pg_temp.cust('cus_c', 'Gamma', 'c@gamma.example'),
  pg_temp.cust('cus_d', 'Delta', 'd@delta.example'), pg_temp.cust('cus_e', '', 'e@epsilon.example'), pg_temp.cust('cus_f', '100%_Off', 'f@free.example'),
  pg_temp.cust('cus_g', 'Gone', null, true), pg_temp.cust('cus_h', 'Eta', 'h@eta.example');

-- A movement, and the MRR days between a customer's movements.
create function pg_temp.mv(c text, d date, k text, amount int, before int) returns void language sql as $$
  insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)
  values ('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', c, d, d + time '09:00', k, amount, before, before + amount, 'usd', amount, 'usd', 1, 'invoice', 'in_x')
$$;
select pg_temp.mv('cus_a', '2026-01-10', 'new', 3000, 0), pg_temp.mv('cus_a', '2026-02-05', 'expansion', 1000, 3000),
  pg_temp.mv('cus_b', '2026-01-20', 'new', 1000, 0), pg_temp.mv('cus_b', '2026-01-28', 'churn', -1000, 1000), pg_temp.mv('cus_b', '2026-03-03', 'reactivation', 2000, 0),
  pg_temp.mv('cus_c', '2026-02-02', 'new', 5000, 0), pg_temp.mv('cus_c', '2026-03-01', 'churn', -5000, 5000),
  pg_temp.mv('cus_h', '2026-03-05', 'new', 700, 0), pg_temp.mv('cus_h', '2026-03-09', 'churn', -700, 700);
insert into mrr_customer_days (workspace_id, source_id, customer_id, from_day, to_day, mrr, mrr_native, native_currency, rate)
select workspace_id, source_id, customer_id, day, lead(day) over (partition by source_id, customer_id order by day), mrr_after, mrr_after, 'usd', 1 from mrr_movements;
select rebuild_mrr_daily('11111111-0000-0000-0000-000000000001');

insert into stripe_products (source_id, workspace_id, id, name, raw) values ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'prod_pro', 'Pro', '{}');
insert into stripe_prices (source_id, workspace_id, id, product_id, raw) values
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'price_pro', 'prod_pro', '{}'),
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'price_nick', null, '{"nickname": "Extra seats"}');
create function pg_temp.sub(id text, c text, st text, price text, pause jsonb default null) returns void language sql as $$
  insert into stripe_subscriptions (source_id, workspace_id, id, customer_id, status, created, start_date, current_period_end, cancel_at_period_end, pause_collection, raw)
  values ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', id, c, st, '2026-01-10', '2026-01-10', '2026-04-10', id = 'sub_a', pause, '{}');
  insert into stripe_subscription_items (source_id, workspace_id, id, subscription_id, price_id, quantity, created, raw)
  values ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'si_' || id, id, price, 2, '2026-01-10', '{}');
$$;
select pg_temp.sub('sub_a', 'cus_a', 'active', 'price_pro'), pg_temp.sub('sub_a2', 'cus_a', 'active', 'price_nick'), pg_temp.sub('sub_a3', 'cus_a', 'canceled', 'price_old'),
  pg_temp.sub('sub_b', 'cus_b', 'past_due', 'price_pro'), pg_temp.sub('sub_c', 'cus_c', 'canceled', 'price_pro'), pg_temp.sub('sub_d', 'cus_d', 'trialing', 'price_pro'),
  pg_temp.sub('sub_f', 'cus_f', 'active', 'price_pro'), pg_temp.sub('sub_h', 'cus_h', 'active', 'price_pro', '{"behavior": "void"}');

-- cus_a's money: $30 with $5 refunded, €20, a failed charge, and an authorization that was never captured.
insert into stripe_charges (source_id, workspace_id, id, customer_id, status, amount, amount_refunded, currency, created, raw) values
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'ch_1', 'cus_a', 'succeeded', 3000, 500, 'usd', '2026-01-10 09:00Z', '{"amount_captured": 3000}'),
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'ch_2', 'cus_a', 'succeeded', 2000, 0, 'eur', '2026-02-10 09:00Z', '{}'),
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'ch_3', 'cus_a', 'failed', 9900, 0, 'usd', '2026-02-11 09:00Z', '{"amount_captured": 0}'),
  ('1a000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'ch_4', 'cus_a', 'succeeded', 7700, 0, 'usd', '2026-02-12 09:00Z', '{"amount_captured": 0}');
insert into feed_items (workspace_id, source_id, customer_id, key, kind, at, amount, currency, original_amount, original_currency, object_type, object_id) values
  ('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a', 'signup:cus_a:2026-01-10', 'signup', '2026-01-10 08:00Z', 3000, 'usd', 3000, 'usd', 'invoice', 'in_x'),
  ('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a', 'failed_payment:ch_3', 'failed_payment', '2026-02-11 09:00Z', 9900, 'usd', 9900, 'usd', 'charge', 'ch_3');

-- cus_a came from the website and paid after the first visit. cus_b was a customer before it, so its source stays out.
insert into sites (id, workspace_id, domain) values ('d0000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'acme.example');
insert into site_visitors (id, site_id, workspace_id, vid, first_channel, first_source, first_landing, last_channel, last_source)
select v, 'd0000000-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', v, 'AI', 'ChatGPT', '/', 'AI', 'ChatGPT'
from unnest(array['e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002']::uuid[]) v;
insert into site_customers (source_id, customer_id, workspace_id, visitor_id, method, attributed) values
  ('1a000000-0000-0000-0000-000000000001', 'cus_a', '11111111-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'checkout', true),
  ('1a000000-0000-0000-0000-000000000001', 'cus_b', '11111111-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'email', false);

-- Bo, a plain member -------------------------------------------------------------------------------------------
select pg_temp.as_user('b0000000-0000-0000-0000-000000000001');
set role authenticated;
create function pg_temp.list(q text, st text, sort text default 'mrr', lim int default null, off int default 0) returns jsonb language sql as $$
  select public.customer_list('11111111-0000-0000-0000-000000000001', q, st, sort, lim, off)
$$;
create function pg_temp.ids(j jsonb) returns text language sql as $$
  select string_agg(r ->> 'customer_id', ',' order by n) from jsonb_array_elements(j -> 'rows') with ordinality x(r, n)
$$;

select pg_temp.check((select string_agg(customer_id || '=' || status, ',' order by customer_id) from customer_rows('11111111-0000-0000-0000-000000000001'))
  = 'cus_a=active,cus_b=past_due,cus_c=canceled,cus_d=trialing,cus_e=none,cus_f=free,cus_h=paused', 'statuses');
select pg_temp.check(pg_temp.ids(pg_temp.list(null, null)) = 'cus_a,cus_b,cus_f,cus_d,cus_e,cus_h,cus_c', 'by MRR, then by name');
select pg_temp.check((pg_temp.list(null, null) ->> 'total')::int = 7 and (pg_temp.list(null, null) ->> 'mrr')::int = 6000, 'totals over every match');
-- The list and the dashboard agree.
select pg_temp.check((pg_temp.list(null, 'paying') ->> 'total')::numeric = metric_window('11111111-0000-0000-0000-000000000001', 'active_customers', '2026-01-01', (now() at time zone 'utc')::date)
  and (pg_temp.list(null, 'paying') ->> 'mrr')::numeric = metric_window('11111111-0000-0000-0000-000000000001', 'mrr', '2026-01-01', (now() at time zone 'utc')::date), 'paying customers aren''t the dashboard''s active customers');
select pg_temp.check(pg_temp.ids(pg_temp.list(null, 'past_due')) = 'cus_b', 'status filter');
select pg_temp.check(pg_temp.ids(pg_temp.list(null, null, 'newest', 4)) = 'cus_h,cus_c,cus_b,cus_a', 'newest first');
select pg_temp.check(pg_temp.ids(pg_temp.list(null, null, 'name', 2)) = 'cus_f,cus_a' and pg_temp.ids(pg_temp.list(null, null, 'name', 2, 2)) = 'cus_b,cus_d', 'pages by name');
select pg_temp.check((pg_temp.list(null, null, 'name', 2, 2) ->> 'total')::int = 7 and pg_temp.list(null, null, 'mrr', 50, 700) -> 'rows' = '[]', 'a page keeps the full total');
select pg_temp.check(pg_temp.ids(pg_temp.list('  GAMMA.ex ', null)) = 'cus_c' and pg_temp.ids(pg_temp.list('cus_e', null)) = 'cus_e', 'search by email and id');
-- % and _ are letters to look for, never wildcards.
select pg_temp.check(pg_temp.ids(pg_temp.list('%_', null)) = 'cus_f' and pg_temp.ids(pg_temp.list('a%a', null)) is null, 'a search with % or _');
select pg_temp.check(pg_temp.list('alpha', null) #> '{rows,0,plans}' = '["Extra seats", "Pro"]' and pg_temp.list('gamma', null) #> '{rows,0,plans}' = '[]', 'plans still running');
select pg_temp.check(pg_temp.err($q$select pg_temp.list(null, 'nope')$q$) = 'Unknown status' and pg_temp.err($q$select pg_temp.list(null, null, 'nope')$q$) = 'Unknown sort', 'a bad filter was taken');

create function pg_temp.a() returns jsonb language sql as $$
  select public.customer_profile('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a')
$$;
select pg_temp.check(pg_temp.a() ->> 'name' = 'Alpha' and pg_temp.a() ->> 'since' = '2026-01-10' and (pg_temp.a() ->> 'mrr')::int = 4000, 'the profile''s head');
select pg_temp.check(pg_temp.a() -> 'paid' = '[{"currency": "usd", "amount": 2500}, {"currency": "eur", "amount": 2000}]', 'paid: per currency, less refunds, captured only');
select pg_temp.check((select string_agg(e ->> 'kind', ',' order by n) from jsonb_array_elements(pg_temp.a() -> 'events') with ordinality x(e, n)) = 'failed_payment,payment,payment,signup', 'events, newest first');
select pg_temp.check(pg_temp.a() -> 'days' = '[{"from": "2026-01-10", "to": "2026-02-05", "mrr": 3000}, {"from": "2026-02-05", "to": null, "mrr": 4000}]', 'MRR over time');
select pg_temp.check(jsonb_array_length(pg_temp.a() -> 'subscriptions') = 3 and exists (
  select 1 from jsonb_array_elements(pg_temp.a() -> 'subscriptions') s where s ->> 'id' = 'sub_a' and (s ->> 'cancel_at')::timestamptz = '2026-04-10' and s #>> '{plans,0,name}' = 'Pro' and (s #>> '{plans,0,quantity}')::int = 2), 'subscriptions');
select pg_temp.check(customer_profile('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_zz') is null, 'a customer that isn''t there');

create function pg_temp.came(c text) returns text language sql as $$
  select concat_ws(' ', right(p ->> 'visitor', 1), p ->> 'source') from public.customer_profile('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', c) p
$$;
select pg_temp.check(pg_temp.came('cus_a') = '1 ChatGPT' and pg_temp.came('cus_b') = '2' and pg_temp.came('cus_c') = '', 'who they were on the website');

-- Cohorts as of Mar 15. January: a and b (4000). End of Jan: a (3000), b gone. End of Feb: a (4000). March so far:
-- a and b (4000 + 2000), since b came back. February: c (5000), gone in March. March: h (700), gone by the 15th.
select pg_temp.check((select string_agg(concat_ws(':', to_char(cohort, 'Mon'), month, customers, start_mrr, active, mrr, partial), ' ' order by cohort, month)
  from cohort_retention('11111111-0000-0000-0000-000000000001', 12, '2026-03-15'))
  = 'Jan:0:2:4000:1:3000:f Jan:1:2:4000:1:4000:f Jan:2:2:4000:2:6000:t Feb:0:1:5000:1:5000:f Feb:1:1:5000:0:0:t Mar:0:1:700:0:0:t', 'cohorts');
-- On a month's last day the month is whole; the window drops older months.
select pg_temp.check((select count(*) = 3 and bool_and(not partial) and min(cohort) = '2026-02-01' from cohort_retention('11111111-0000-0000-0000-000000000001', 2, '2026-03-31')), 'two months, on the last day');
select pg_temp.check((select sum(customers) from cohort_retention('11111111-0000-0000-0000-000000000001', 36, '2026-12-31') where month = 0)
  = metric_window('11111111-0000-0000-0000-000000000001', 'new_customers', '2026-01-01', '2026-12-31'), 'cohort sizes don''t add up to new customers');

reset role;

-- Cat (Other) gets nothing of Acme's ---------------------------------------------------------------------------
select pg_temp.as_user('c0000000-0000-0000-0000-000000000001');
set role authenticated;
select pg_temp.check((select count(*) from customer_rows('11111111-0000-0000-0000-000000000001')) = 0
  and customer_plans('1a000000-0000-0000-0000-000000000001', 'cus_a') = '[]' and customer_list('11111111-0000-0000-0000-000000000001') is null
  and customer_profile('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a') is null
  and customer_profile('22222222-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a') is null
  and (select count(*) from cohort_retention('11111111-0000-0000-0000-000000000001')) = 0, 'Cat read Acme');
select pg_temp.check(customer_list('22222222-0000-0000-0000-000000000001') = '{"total": 0, "mrr": 0, "rows": []}', 'an empty workspace');
reset role;
set role anon;
select pg_temp.check((select bool_and(pg_temp.err(q) like 'permission denied%') from unnest(array[
  $q$select customer_list('11111111-0000-0000-0000-000000000001')$q$, $q$select customer_profile('11111111-0000-0000-0000-000000000001', '1a000000-0000-0000-0000-000000000001', 'cus_a')$q$,
  $q$select * from cohort_retention('11111111-0000-0000-0000-000000000001')$q$]) q), 'anon got in');
reset role;

\o
select 'customers tests passed' as result;
