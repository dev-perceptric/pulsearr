import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  PULSE_METRICS_QUEUE,
  PulseMetricsJobData,
  PulseMetricsJobs,
} from '../PulseMetrics.constants';

const BASE = {
  removeOnComplete: true,
  removeOnFail: 200,
  attempts: 4,
  backoff: { type: 'exponential', delay: 15_000 },
};

/**
 * PulseARR B3: adding metrics jobs. Each has a job id, so a burst of Stripe changes builds once: a customer a few
 * seconds after its last change, the daily totals a little after that, everyone shortly after an import.
 */
@Injectable()
export class PulseMetricsQueueService {
  constructor(
    @InjectQueue(PULSE_METRICS_QUEUE) private readonly queue: Queue,
  ) {}

  /** Add a job, or bring a waiting one forward when `now`. A job already running gets one more after it. */
  private async add(
    name: string,
    data: PulseMetricsJobData,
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
      PulseMetricsJobs.Customer,
      { organizationId, customerId },
      `mrr:${organizationId}:${customerId}`,
      5_000,
    );
  }

  all(organizationId: string, now = false) {
    return this.add(
      PulseMetricsJobs.All,
      { organizationId },
      `all:${organizationId}`,
      30_000,
      now,
    );
  }

  daily(organizationId: string) {
    return this.add(
      PulseMetricsJobs.Daily,
      { organizationId },
      `daily:${organizationId}`,
      10_000,
    );
  }

  /** Whether another metrics job for the company is running now. */
  async running(organizationId: string, exceptJobId?: string) {
    const active = await this.queue.getJobs(['active']);
    return active.some(
      (j) => j.id !== exceptJobId && j.data?.organizationId === organizationId,
    );
  }

  /** Nightly: rebuild every company, and load the day's currency rates. */
  async schedule() {
    await this.queue.add(
      PulseMetricsJobs.ScanAll,
      {},
      {
        repeat: { pattern: '41 4 * * *' },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
    await this.queue.add(
      PulseMetricsJobs.Fx,
      {},
      {
        repeat: { pattern: '23 16 * * *' },
        removeOnComplete: true,
        removeOnFail: 20,
        attempts: 3,
        backoff: { type: 'exponential', delay: 60_000 },
      },
    );
  }
}
