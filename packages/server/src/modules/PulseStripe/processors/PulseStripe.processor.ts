import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, Scope } from '@nestjs/common';
import { DelayedError, Job } from 'bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ClsService, UseCls } from 'nestjs-cls';
import { TenantModel } from '@/modules/System/models/TenantModel';
import { PulseStripeAccount } from '../models/PulseStripeAccount.model';
import {
  PULSE_STRIPE_QUEUE,
  PulseStripeEvent,
  PulseStripeEvents,
  PulseStripeJobData,
  PulseStripeJobs,
} from '../PulseStripe.constants';
import { WaitError, stopJob } from '../services/errors';
import { PulseStripeBackfillService } from '../services/PulseStripeBackfill.service';
import { PulseStripeBooksService } from '../services/PulseStripeBooks.service';
import { PulseStripeQueueService } from '../services/PulseStripeQueue.service';
import { PulseStripeSyncService } from '../services/PulseStripeSync.service';

/**
 * PulseARR: runs Stripe jobs. Each job names its company; the company's database is chosen through CLS.
 * A WaitError (Stripe asked us to slow down) puts the job back to wait without using up an attempt.
 */
@Processor({ name: PULSE_STRIPE_QUEUE, scope: Scope.REQUEST })
export class PulseStripeProcessor extends WorkerHost {
  private readonly logger = new Logger(PulseStripeProcessor.name);

  constructor(
    private readonly cls: ClsService,
    private readonly backfill: PulseStripeBackfillService,
    private readonly sync: PulseStripeSyncService,
    private readonly books: PulseStripeBooksService,
    private readonly events: EventEmitter2,
    private readonly queue: PulseStripeQueueService,
    @Inject(PulseStripeAccount.name)
    private readonly accountModel: typeof PulseStripeAccount,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
  ) {
    super();
  }

  @UseCls()
  async process(job: Job<PulseStripeJobData>, token?: string) {
    try {
      return await this.run(job);
    } catch (e) {
      if (e instanceof WaitError && token) {
        this.logger.warn(
          `${job.name} ${job.id}: ${e.message}; waiting ${e.waitMs} ms`,
        );
        await job.moveToDelayed(Date.now() + e.waitMs, token);
        throw new DelayedError();
      }
      throw e;
    }
  }

  private async run(job: Job<PulseStripeJobData>) {
    const d = job.data ?? {};
    if (
      job.name === PulseStripeJobs.ScanPoll ||
      job.name === PulseStripeJobs.ScanCheck
    )
      return this.scan(job.name);
    const organizationId = d.organizationId;
    if (
      typeof organizationId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(organizationId)
    )
      throw stopJob('no company on the job');
    this.cls.set('organizationId', organizationId);
    switch (job.name) {
      case PulseStripeJobs.Backfill:
        return this.backfill.run(organizationId, d.sourceId, d.object);
      case PulseStripeJobs.SyncObject:
        return this.sync.syncObject(
          organizationId,
          d.sourceId,
          d.objectType,
          d.objectId,
        );
      case PulseStripeJobs.PollEvents:
        return this.sync.pollEvents(organizationId);
      case PulseStripeJobs.Check: {
        const r = await this.sync.check();
        await this.queue.book(organizationId);
        const source = await this.sync.currentSource();
        if (source)
          await this.events.emitAsync(PulseStripeEvents.Checked, {
            organizationId,
            sourceId: source.id,
          } satisfies PulseStripeEvent);
        return r;
      }
      case PulseStripeJobs.Book:
        // One booking at a time per company: two at once could book the same day twice.
        if (await this.queue.bookRunning(organizationId, String(job.id)))
          throw new WaitError('another booking is running', 15_000);
        return this.books.run();
      default:
        throw stopJob(`unknown job ${job.name}`);
    }
  }

  /** Queue a poll (or the nightly check) for every ready company that has Stripe connected. */
  private async scan(name: string) {
    const links = await this.accountModel.query().distinct('tenantId');
    const ids = links.map((l) => l.tenantId);
    if (!ids.length) return { companies: 0 };
    const tenants = await this.tenantModel
      .query()
      .whereIn('id', ids)
      .whereNotNull('initializedAt')
      .whereNotNull('seededAt');
    const day = new Date().toISOString().slice(0, 10);
    for (const t of tenants) {
      if (name === PulseStripeJobs.ScanPoll)
        await this.queue.pollEvents(t.organizationId);
      else await this.queue.check(t.organizationId, day);
    }
    return { companies: tenants.length };
  }
}
