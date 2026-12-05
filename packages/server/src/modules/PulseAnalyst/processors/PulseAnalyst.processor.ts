import { Processor, WorkerHost } from '@nestjs/bullmq';
import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  Scope,
} from '@nestjs/common';
import { Job } from 'bullmq';
import { ClsService, UseCls } from 'nestjs-cls';
import { stopJob } from '@/modules/PulseStripe/services/errors';
import { TenantModel } from '@/modules/System/models/TenantModel';
import { isMonth } from '@/modules/PulseClose/lib/period';
import {
  PULSE_ANALYST_QUEUE,
  PulseAnalystJobData,
  PulseAnalystJobs,
} from '../PulseAnalyst.constants';
import { PulseAnalystNotesService } from '../services/PulseAnalystNotes.service';
import { PulseAnalystQueueService } from '../services/PulseAnalystQueue.service';

/** PulseARR B7: writes the monthly notes, in each company's database (through CLS). */
@Processor({ name: PULSE_ANALYST_QUEUE, scope: Scope.REQUEST })
export class PulseAnalystProcessor extends WorkerHost {
  private readonly logger = new Logger(PulseAnalystProcessor.name);

  constructor(
    private readonly cls: ClsService,
    private readonly notes: PulseAnalystNotesService,
    private readonly queue: PulseAnalystQueueService,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
  ) {
    super();
  }

  @UseCls()
  async process(job: Job<PulseAnalystJobData>) {
    if (job.name === PulseAnalystJobs.ScanAll) return this.scan();
    if (job.name !== PulseAnalystJobs.Note)
      throw stopJob(`unknown job ${job.name}`);
    const org = job.data?.organizationId;
    if (typeof org !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(org))
      throw stopJob('no company on the job');
    this.cls.set('organizationId', org);
    const month =
      job.data.month && isMonth(job.data.month)
        ? job.data.month
        : await this.notes.lastMonth();
    const note = await this.notes.write(month);
    return { month, source: note.source, unverified: note.unverified.length };
  }

  private async scan() {
    const tenants = await this.tenantModel
      .query()
      .whereNotNull('initializedAt')
      .whereNotNull('seededAt');
    for (const t of tenants) await this.queue.note(t.organizationId);
    return { companies: tenants.length };
  }
}

/** Puts the monthly job on the queue when the app starts (a repeat job is added once, by its pattern). */
@Injectable()
export class PulseAnalystBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger(PulseAnalystBootstrap.name);

  constructor(private readonly queue: PulseAnalystQueueService) {}

  async onApplicationBootstrap() {
    await this.queue
      .schedule()
      .catch((e) => this.logger.warn(`schedule: ${(e as Error).message}`));
  }
}
