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
  PULSE_METRICS_QUEUE,
  PulseMetricsJobData,
  PulseMetricsJobs,
} from '../PulseMetrics.constants';
import { PulseFxService } from '../services/PulseFx.service';
import { PulseMetricsBuildService } from '../services/PulseMetricsBuild.service';
import { PulseMetricsQueueService } from '../services/PulseMetricsQueue.service';

/** PulseARR B3: runs metrics jobs, one at a time per company, in that company's database (through CLS). */
@Processor({ name: PULSE_METRICS_QUEUE, scope: Scope.REQUEST })
export class PulseMetricsProcessor extends WorkerHost {
  private readonly logger = new Logger(PulseMetricsProcessor.name);

  constructor(
    private readonly cls: ClsService,
    private readonly build: PulseMetricsBuildService,
    private readonly fx: PulseFxService,
    private readonly queue: PulseMetricsQueueService,
    @Inject(PulseStripeAccount.name)
    private readonly accountModel: typeof PulseStripeAccount,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
  ) {
    super();
  }

  @UseCls()
  async process(job: Job<PulseMetricsJobData>, token?: string) {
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

  private async run(job: Job<PulseMetricsJobData>) {
    if (job.name === PulseMetricsJobs.Fx)
      return { added: await this.fx.load() };
    if (job.name === PulseMetricsJobs.ScanAll) return this.scan();
    const org = job.data?.organizationId;
    if (typeof org !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(org))
      throw stopJob('no company on the job');
    this.cls.set('organizationId', org);
    if (await this.queue.running(org, String(job.id)))
      throw new WaitError('another metrics job is running', 10_000);
    switch (job.name) {
      case PulseMetricsJobs.Customer: {
        const id = job.data.customerId;
        if (typeof id !== 'string' || !id || id.length > 64)
          throw stopJob('no customer on the job');
        const r = await this.build.build([id]);
        return r;
      }
      case PulseMetricsJobs.All:
        return this.build.build(null);
      case PulseMetricsJobs.Daily:
        return { days: await this.build.daily() };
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

/** Puts the nightly jobs on the queue when the app starts (repeat jobs are added once, by their pattern). */
@Injectable()
export class PulseMetricsBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger(PulseMetricsBootstrap.name);

  constructor(private readonly queue: PulseMetricsQueueService) {}

  async onApplicationBootstrap() {
    await this.queue
      .schedule()
      .catch((e) => this.logger.warn(`schedule: ${(e as Error).message}`));
  }
}
