import { UnrecoverableError } from 'bullmq';

/** The job should wait and run again later, without using up an attempt (Stripe asked us to slow down). */
export class WaitError extends Error {
  constructor(
    message: string,
    public readonly waitMs: number,
  ) {
    super(message);
    this.name = 'WaitError';
  }
}

/** The job must not run again: trying won't change the answer. */
export const stopJob = (message: string) => new UnrecoverableError(message);
