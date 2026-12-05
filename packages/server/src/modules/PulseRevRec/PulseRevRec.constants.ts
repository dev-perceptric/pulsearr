export const PULSE_REV_REC_QUEUE = 'pulse-rev-rec';

export const PulseRevRecJobs = {
  /** Build one customer's schedules, then post the journals soon after. Data: organizationId, customerId. */
  Customer: 'customer',
  /** Build every customer's schedules, then post. Data: organizationId. */
  All: 'all',
  /** Post the monthly deferred revenue journals. Data: organizationId. */
  Post: 'post',
  /** Nightly: queue All for every company with Stripe connected (a month closes, schedules move on). */
  ScanAll: 'scan-all',
} as const;

export type PulseRevRecJobData = {
  organizationId?: string;
  customerId?: string;
};
