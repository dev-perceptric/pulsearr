export const PULSE_STRIPE_QUEUE = 'pulse-stripe';

export const PulseStripeJobs = {
  /** Load one object type's history. Data: organizationId, sourceId, object. */
  Backfill: 'backfill',
  /** Fetch one object fresh and write it. Data: organizationId, sourceId, objectType, objectId. */
  SyncObject: 'sync-object',
  /** Read Stripe events since the last one. Data: organizationId. */
  PollEvents: 'poll-events',
  /** Nightly: refetch every open subscription. Data: organizationId. */
  Check: 'check',
  /** Every 5 minutes / nightly: enqueue PollEvents / Check for every company with Stripe connected. */
  ScanPoll: 'scan-poll',
  ScanCheck: 'scan-check',
  /** B2: book Stripe activity into journals and match payouts to the bank. Data: organizationId. */
  Book: 'book',
} as const;

/** How long a book job waits, so a burst of changes is booked once. */
export const BOOK_DELAY_MS = 30_000;

export type PulseStripeJobData = {
  organizationId?: string;
  sourceId?: number;
  object?: string;
  objectType?: string;
  objectId?: string;
};

export const RECONNECT = 'Stripe access was removed. Connect Stripe again.';
