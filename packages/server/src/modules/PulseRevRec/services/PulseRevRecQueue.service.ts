import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  PULSE_REV_REC_QUEUE,
  PulseRevRecJobData,
  PulseRevRecJobs,
} from '../PulseRevRec.constants';

const BASE = {
  removeOnComplete: true,
  removeOnFail: 200,
  attempts: 4,
  backoff: { type: 'exponential', delay: 15_000 },
};

/**
 * PulseARR B4: adding revenue recognition jobs. Each has a job id, so a burst of Stripe changes builds once: a
 * customer a few seconds after its last change, the journals a little after that.
 */
@Injectable()
export class PulseRevRecQueueService {
  constructor(
    @InjectQueue(PULSE_REV_REC_QUEUE) private readonly queue: Queue,
  ) {}

  /** Add a job, or bring a waiting one forward when `now`. A job already running gets one more after it. */
  private async add(
    name: string,
    data: PulseRevRecJobData,
    id: string,
    delay: number,
    now = false,
  ) {
    const job = await this.queue.getJob(id);
    if (job) {
      const state = await job.getState();
      if (state === 'delayed') {
        if (now) await job.promote().catch(() => undefined);
        return job;
      }
      if (state === 'waiting' || state === 'prioritized') return job;
      if (state === 'active')
        return this.queue.add(name, data, {
          ...BASE,
          delay: Math.max(delay, 2_000),
          jobId: `${id}:next`,
        });
      await job.remove().catch(() => undefined);
    }
    return this.queue.add(name, data, {
      ...BASE,
      delay: now ? 0 : delay,
      jobId: id,
    });
  }

  customer(organizationId: string, customerId: string) {
    return this.add(
      PulseRevRecJobs.Customer,
      { organizationId, customerId },
      `rr:${organizationId}:${customerId}`,
      5_000,
    );
  }

  all(organizationId: string, now = false) {
    return this.add(
      PulseRevRecJobs.All,
      { organizationId },
      `rr-all:${organizationId}`,
      30_000,
      now,
    );
  }

  post(organizationId: string, now = false) {
    return this.add(
      PulseRevRecJobs.Post,
      { organizationId },
      `rr-post:${organizationId}`,
      20_000,
      now,
    );
  }

  /** Whether another revenue recognition job for the company is running now. */
  async running(organizationId: string, exceptJobId?: string) {
    const active = await this.queue.getJobs(['active']);
    return active.some(
      (j) => j.id !== exceptJobId && j.data?.organizationId === organizationId,
    );
  }

  /** Nightly: build and post every company. */
  async schedule() {
    await this.queue.add(
      PulseRevRecJobs.ScanAll,
      {},
      {
        repeat: { pattern: '53 4 * * *' },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
