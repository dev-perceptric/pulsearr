-- Migration 034 rebuilds the customers with a discounted invoice, and only those: one job each however many lines they
-- have, in their own workspace, and running it again adds nothing while the jobs wait.
\set ON_ERROR_STOP on
set client_min_messages = warning;
\o /dev/null

create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'ONCE COUPONS TEST FAILED: %', what; end if;
end $$;

insert into workspaces (id, name) values ('d0000000-0000-0000-0000-000000000034', 'Coupons'), ('e0000000-0000-0000-0000-000000000034', 'Other');
insert into sources (id, workspace_id, kind, account_id, status) values
  ('50000000-0000-0000-0000-000000000034', 'd0000000-0000-0000-0000-000000000034', 'stripe_key', 'acct_once', 'live'),
  ('60000000-0000-0000-0000-000000000034', 'e0000000-0000-0000-0000-000000000034', 'stripe_key', 'acct_other', 'live');

create temp table l (n int, src uuid, ws uuid, cus text, off int);
insert into l values
  (1, '50000000-0000-0000-0000-000000000034', 'd0000000-0000-0000-0000-000000000034', 'cus_half', 2500),
  (2, '50000000-0000-0000-0000-000000000034', 'd0000000-0000-0000-0000-000000000034', 'cus_half', 2500),
  (3, '50000000-0000-0000-0000-000000000034', 'd0000000-0000-0000-0000-000000000034', 'cus_full', 0),
  (4, '60000000-0000-0000-0000-000000000034', 'e0000000-0000-0000-0000-000000000034', 'cus_other', 1000);
insert into stripe_invoices (source_id, workspace_id, id, customer_id, raw) select src, ws, 'in_' || n, cus, '{}' from l;
insert into stripe_invoice_lines (source_id, workspace_id, invoice_id, id, customer_id, amount, discount_amount, raw)
  select src, ws, 'in_' || n, 'il_' || n, cus, 5000, off, '{}' from l;

\i supabase/migrations/034_once_coupons.sql
\i supabase/migrations/034_once_coupons.sql

select pg_temp.check((select array_agg(key order by key) from jobs where kind = 'mrr.rebuild_customer')
  = array['50000000-0000-0000-0000-000000000034:cus_half', '60000000-0000-0000-0000-000000000034:cus_other'], 'the wrong customers are rebuilt');
select pg_temp.check((select payload = jsonb_build_object('workspace_id', workspace_id, 'source_id', '60000000-0000-0000-0000-000000000034', 'customer_id', 'cus_other')
  from jobs where key like '%cus_other'), 'the job lacks what the worker needs');
