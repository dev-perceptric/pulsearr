import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  BOOK_DELAY_MS,
  PULSE_STRIPE_QUEUE,
  PulseStripeJobData,
  PulseStripeJobs,
} from '../PulseStripe.constants';

const BASE = {
  removeOnComplete: true,
  removeOnFail: 200,
  attempts: 6,
  backoff: { type: 'exponential', delay: 10_000 },
};

/**
 * PulseARR: adding Stripe jobs. Each job has a job id, so the same work queued twice while it waits runs once.
 * A sync for an object that changes again while its job runs is queued again by the job itself (SyncService).
 */
@Injectable()
export class PulseStripeQueueService {
  constructor(@InjectQueue(PULSE_STRIPE_QUEUE) private readonly queue: Queue) {}

  backfill(organizationId: string, sourceId: number, object: string) {
    return this.queue.add(
      PulseStripeJobs.Backfill,
      { organizationId, sourceId, object } satisfies PulseStripeJobData,
      {
        ...BASE,
        attempts: 10,
        jobId: `backfill:${organizationId}:${sourceId}:${object}`,
      },
    );
  }

  syncObject(
    organizationId: string,
    sourceId: number,
    objectType: string,
    objectId: string,
    again = false,
  ) {
    const id = `sync:${organizationId}:${sourceId}:${objectId}`;
    return this.queue.add(
      PulseStripeJobs.SyncObject,
      {
        organizationId,
        sourceId,
        objectType,
        objectId,
      } satisfies PulseStripeJobData,
      // A short delay gathers a burst of events for one object into one fetch.
      {
        ...BASE,
        delay: 2_000,
        jobId: again ? `${id}:again:${Date.now()}` : id,
      },
    );
  }

  pollEvents(organizationId: string) {
    return this.queue.add(
      PulseStripeJobs.PollEvents,
      { organizationId },
      { ...BASE, attempts: 2, jobId: `poll:${organizationId}` },
    );
  }

  check(organizationId: string, day: string) {
    return this.queue.add(
      PulseStripeJobs.Check,
      { organizationId },
      { ...BASE, attempts: 3, jobId: `check:${organizationId}:${day}` },
    );
  }

  /**
   * B2: book the company's Stripe activity. Waits a little so a burst of changes is booked once; `now` runs it
   * at once. While a book job runs, one more is queued as `:next` so changes made during the run are booked too.
   */
  async book(organizationId: string, now = false) {
    const id = `book:${organizationId}`;
    const delay = now ? 0 : BOOK_DELAY_MS;
    const job = await this.queue.getJob(id);
    if (job) {
      const state = await job.getState();
      if (state === 'delayed') {
        if (now) await job.promote().catch(() => undefined);
        return job;
      }
      if (state === 'waiting' || state === 'prioritized') return job;
      if (state === 'active')
        return this.queue.add(
          PulseStripeJobs.Book,
          { organizationId },
          {
            ...BASE,
            attempts: 3,
            delay: Math.max(delay, 2_000),
            jobId: `${id}:next`,
          },
        );
      await job.remove().catch(() => undefined);
    }
    return this.queue.add(
      PulseStripeJobs.Book,
      { organizationId },
      { ...BASE, attempts: 3, delay, jobId: id },
    );
  }

  /** Whether another book job for the company is running now. */
  async bookRunning(organizationId: string, exceptJobId?: string) {
    for (const id of [
      `book:${organizationId}`,
      `book:${organizationId}:next`,
    ]) {
      if (id === exceptJobId) continue;
      const job = await this.queue.getJob(id);
      if (job && (await job.getState()) === 'active') return true;
    }
    return false;
  }

  /** The repeating scans: events every 5 minutes, the check every night. */
  async schedule() {
    await this.queue.add(
      PulseStripeJobs.ScanPoll,
      {},
      {
        repeat: { pattern: '*/5 * * * *' },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
    await this.queue.add(
      PulseStripeJobs.ScanCheck,
      {},
      {
        repeat: { pattern: '17 3 * * *' },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
