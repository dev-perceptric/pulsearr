-- PulseARR migration 034: rebuild the MRR history of every customer with a discounted invoice. The engine now leaves out
-- discounts for one invoice only, which it used to count until the next invoice came (src/lib/mrr/stripe.ts). The
-- nightly check compares today's MRR, which was right, so it would never find these.
--
-- Push this only once the worker with that change is live, or the old one rebuilds them as they were. Running it twice
-- only rebuilds them again, with the same result.

select public.enqueue_job(c.workspace_id, 'mrr.rebuild_customer', c.source_id::text || ':' || c.customer_id,
  jsonb_build_object('workspace_id', c.workspace_id, 'source_id', c.source_id, 'customer_id', c.customer_id))
from (select distinct workspace_id, source_id, customer_id from public.stripe_invoice_lines where discount_amount <> 0) c
where c.customer_id ~ '^cus_[A-Za-z0-9]+$';
