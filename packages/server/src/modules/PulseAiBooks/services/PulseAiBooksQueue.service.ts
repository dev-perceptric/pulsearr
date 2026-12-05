import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  PULSE_AI_BOOKS_QUEUE,
  PulseAiBooksJobData,
  PulseAiBooksJobs,
} from '../PulseAiBooks.constants';

const BASE = {
  removeOnComplete: true,
  removeOnFail: 200,
  attempts: 3,
  backoff: { type: 'exponential', delay: 30_000 },
};

/**
 * PulseARR B5: adding label jobs. One job id per company, so a bank feed sync of many lines labels once, about half a
 * minute after the last line came in.
 */
@Injectable()
export class PulseAiBooksQueueService {
  constructor(
    @InjectQueue(PULSE_AI_BOOKS_QUEUE) private readonly queue: Queue,
  ) {}

  async label(organizationId: string, now = false) {
    const id = `ai-label:${organizationId}`;
    const name = PulseAiBooksJobs.Label;
    const data: PulseAiBooksJobData = { organizationId };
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
          delay: now ? 2_000 : 30_000,
          jobId: `${id}:next`,
        });
      await job.remove().catch(() => undefined);
    }
    return this.queue.add(name, data, {
      ...BASE,
      delay: now ? 0 : 30_000,
      jobId: id,
    });
  }

  /** Whether another label job for the company is running now. */
  async running(organizationId: string, exceptJobId?: string) {
    const active = await this.queue.getJobs(['active']);
    return active.some(
      (j) => j.id !== exceptJobId && j.data?.organizationId === organizationId,
    );
  }
}
