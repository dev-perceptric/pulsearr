export const PULSE_METRICS_QUEUE = 'pulse-metrics';

export const PulseMetricsJobs = {
  /** Build one customer's MRR, then the daily totals. Data: organizationId, customerId. */
  Customer: 'customer',
  /** Build every customer, then the daily totals. Data: organizationId. */
  All: 'all',
  /** Rebuild the daily totals from the movements. Data: organizationId. */
  Daily: 'daily',
  /** Nightly: queue All for every company with Stripe connected (MRR moves with time: trials end, invoices age). */
  ScanAll: 'scan-all',
  /** Daily: load the European Central Bank's rates. */
  Fx: 'fx',
} as const;

export type PulseMetricsJobData = {
  organizationId?: string;
  customerId?: string;
};
