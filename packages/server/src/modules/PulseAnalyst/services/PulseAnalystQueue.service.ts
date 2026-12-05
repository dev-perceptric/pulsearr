import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  PULSE_ANALYST_QUEUE,
  PulseAnalystJobData,
  PulseAnalystJobs,
} from '../PulseAnalyst.constants';

/** PulseARR B7: the monthly "what changed" note jobs. */
@Injectable()
export class PulseAnalystQueueService {
  constructor(
    @InjectQueue(PULSE_ANALYST_QUEUE) private readonly queue: Queue,
  ) {}

  /** One company's note. The job id stops the same note from being written twice at once. */
  note(organizationId: string, month?: string) {
    const data: PulseAnalystJobData = { organizationId, month };
    return this.queue.add(PulseAnalystJobs.Note, data, {
      jobId: `note:${organizationId}:${month ?? 'last'}`,
      removeOnComplete: true,
      removeOnFail: 200,
      attempts: 3,
      backoff: { type: 'exponential', delay: 60_000 },
    });
  }

  /** On the 2nd of each month, after the nightly metrics build: a note on the month that just ended. */
  async schedule() {
    await this.queue.add(
      PulseAnalystJobs.ScanAll,
      {},
      {
        repeat: { pattern: '17 6 2 * *' },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
