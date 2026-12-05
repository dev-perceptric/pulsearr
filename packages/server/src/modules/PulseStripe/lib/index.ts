// PulseARR: the Stripe helpers, ported from the old PulseARR app (src/lib/stripe).
export * from './client';
export * from './oauth';
export * from './webhook';
export * from './keys';
export * from './rows';

/** The object types the backfill loads, one job each. Older invoices follow the last 12 months (invoices_older). */
export const BACKFILL_OBJECTS = [
  'products',
  'prices',
  'coupons',
  'customers',
  'subscriptions',
  'invoices',
  'charges',
  'refunds',
  'disputes',
  'payouts',
  'balance_transactions',
] as const;
export const OLDER_INVOICES = 'invoices_older';
export type BackfillObject =
  | (typeof BACKFILL_OBJECTS)[number]
  | typeof OLDER_INVOICES;
