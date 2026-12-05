export const PULSE_ANALYST_QUEUE = 'pulse-analyst';

export enum PulseAnalystJobs {
  /** Monthly: a note job for every company. */
  ScanAll = 'scan-all',
  /** One company's note for a month (the month before by default). */
  Note = 'note',
}

export interface PulseAnalystJobData {
  organizationId?: string;
  month?: string;
}
