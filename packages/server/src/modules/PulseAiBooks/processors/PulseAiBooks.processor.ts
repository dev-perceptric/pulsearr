import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, Scope } from '@nestjs/common';
import { DelayedError, Job } from 'bullmq';
import { ClsService, UseCls } from 'nestjs-cls';
import { WaitError, stopJob } from '@/modules/PulseStripe/services/errors';
import {
  PULSE_AI_BOOKS_QUEUE,
  PulseAiBooksJobData,
  PulseAiBooksJobs,
} from '../PulseAiBooks.constants';
import { PulseAiBooksLabelService } from '../services/PulseAiBooksLabel.service';
import { PulseAiBooksQueueService } from '../services/PulseAiBooksQueue.service';

/** PulseARR B5: runs label jobs, one at a time per company, in that company's database (through CLS). */
@Processor({ name: PULSE_AI_BOOKS_QUEUE, scope: Scope.REQUEST })
export class PulseAiBooksProcessor extends WorkerHost {
  private readonly logger = new Logger(PulseAiBooksProcessor.name);

  constructor(
    private readonly cls: ClsService,
    private readonly labeler: PulseAiBooksLabelService,
    private readonly queue: PulseAiBooksQueueService,
  ) {
    super();
  }

  @UseCls()
  async process(job: Job<PulseAiBooksJobData>, token?: string) {
    try {
      return await this.run(job);
    } catch (e) {
      if (e instanceof WaitError && token) {
        await job.moveToDelayed(Date.now() + e.waitMs, token);
        throw new DelayedError();
      }
      throw e;
    }
  }

  private async run(job: Job<PulseAiBooksJobData>) {
    const org = job.data?.organizationId;
    if (typeof org !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(org))
      throw stopJob('no company on the job');
    if (job.name !== PulseAiBooksJobs.Label)
      throw stopJob(`unknown job ${job.name}`);
    this.cls.set('organizationId', org);
    if (await this.queue.running(org, String(job.id)))
      throw new WaitError('another label job is running', 10_000);
    const result = await this.labeler.run();
    if (result.more) await this.queue.label(org, true);
    return result;
  }
}
