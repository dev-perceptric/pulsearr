import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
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
