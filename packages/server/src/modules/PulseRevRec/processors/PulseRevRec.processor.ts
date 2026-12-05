import { Processor, WorkerHost } from '@nestjs/bullmq';
import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  Scope,
} from '@nestjs/common';
import { DelayedError, Job } from 'bullmq';
import { ClsService, UseCls } from 'nestjs-cls';
import { PulseStripeAccount } from '@/modules/PulseStripe/models/PulseStripeAccount.model';
import { WaitError, stopJob } from '@/modules/PulseStripe/services/errors';
import { TenantModel } from '@/modules/System/models/TenantModel';
import {
  PULSE_REV_REC_QUEUE,
  PulseRevRecJobData,
  PulseRevRecJobs,
} from '../PulseRevRec.constants';
import { PulseRevRecBuildService } from '../services/PulseRevRecBuild.service';
import { PulseRevRecPostService } from '../services/PulseRevRecPost.service';
import { PulseRevRecQueueService } from '../services/PulseRevRecQueue.service';

/** PulseARR B4: runs revenue recognition jobs, one at a time per company, in that company's database (through CLS). */
@Processor({ name: PULSE_REV_REC_QUEUE, scope: Scope.REQUEST })
export class PulseRevRecProcessor extends WorkerHost {
  private readonly logger = new Logger(PulseRevRecProcessor.name);

  constructor(
    private readonly cls: ClsService,
    private readonly build: PulseRevRecBuildService,
    private readonly post: PulseRevRecPostService,
    private readonly queue: PulseRevRecQueueService,
    @Inject(PulseStripeAccount.name)
    private readonly accountModel: typeof PulseStripeAccount,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
  ) {
    super();
  }

  @UseCls()
  async process(job: Job<PulseRevRecJobData>, token?: string) {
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

  private async run(job: Job<PulseRevRecJobData>) {
    if (job.name === PulseRevRecJobs.ScanAll) return this.scan();
    const org = job.data?.organizationId;
    if (typeof org !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(org))
      throw stopJob('no company on the job');
    this.cls.set('organizationId', org);
    if (await this.queue.running(org, String(job.id)))
      throw new WaitError('another revenue recognition job is running', 10_000);
    switch (job.name) {
      case PulseRevRecJobs.Customer: {
        const id = job.data.customerId;
        if (typeof id !== 'string' || !id || id.length > 64)
          throw stopJob('no customer on the job');
        const built = await this.build.build([id]);
        await this.queue.post(org);
        return built;
      }
      case PulseRevRecJobs.All: {
        const built = await this.build.build(null);
        const posted = await this.post.post();
        return { built, posted };
      }
      case PulseRevRecJobs.Post:
        return this.post.post();
      default:
        throw stopJob(`unknown job ${job.name}`);
    }
  }

  private async scan() {
    const links = await this.accountModel.query().distinct('tenantId');
    const ids = links.map((l) => l.tenantId);
    if (!ids.length) return { companies: 0 };
    const tenants = await this.tenantModel
      .query()
      .whereIn('id', ids)
      .whereNotNull('initializedAt')
      .whereNotNull('seededAt');
    for (const t of tenants) await this.queue.all(t.organizationId);
    return { companies: tenants.length };
  }
}

/** Puts the nightly job on the queue when the app starts. */
@Injectable()
export class PulseRevRecBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger(PulseRevRecBootstrap.name);

  constructor(private readonly queue: PulseRevRecQueueService) {}

  async onApplicationBootstrap() {
    await this.queue
      .schedule()
      .catch((e) => this.logger.warn(`schedule: ${(e as Error).message}`));
  }
}
