export const PULSE_AI_BOOKS_QUEUE = 'pulse-ai-books';

export const PulseAiBooksJobs = {
  /** Run the bank rules, then label the lines they missed. Data: organizationId. */
  Label: 'label',
} as const;

export type PulseAiBooksJobData = { organizationId?: string };

/** Set in CLS while PulseARR itself labels or undoes a line, so its own subscriber leaves those events alone. */
export const PULSE_AI_ACTING = 'pulseAiBooksActing';

export const SuggestionStatus = {
  /** Below the bar (or labeling on its own is off): waits for the user. */
  Review: 'review',
  /** Labeled by PulseARR on its own. */
  Auto: 'auto',
  /** The user labeled it the way PulseARR suggested. */
  Accepted: 'accepted',
  /** The user labeled it another way. */
  Corrected: 'corrected',
  /** A labeled line was undone: back in the review list. */
  Undone: 'undone',
  /** Claude could not be asked. Tried again on the next run, up to three times. */
  Failed: 'failed',
} as const;

/** Times the same kind of line must be corrected to the same account before PulseARR offers a bank rule. */
export const RULE_OFFER_AFTER = 2;
