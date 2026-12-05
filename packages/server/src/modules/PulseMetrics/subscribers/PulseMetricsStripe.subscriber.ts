import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  PulseStripeEvent,
  PulseStripeEvents,
} from '@/modules/PulseStripe/PulseStripe.constants';
import { PulseMetricsBuildService } from '../services/PulseMetricsBuild.service';
import { PulseMetricsQueueService } from '../services/PulseMetricsQueue.service';

/** Object types whose changes move one customer's MRR. */
const CUSTOMER_TYPES = new Set([
  'customer',
  'subscription',
  'invoice',
  'charge',
  'refund',
]);
/** Object types every customer may use. */
const SHARED_TYPES = new Set(['price', 'coupon']);

/** PulseARR B3: rebuild the metrics when Stripe data changes. */
@Injectable()
export class PulseMetricsStripeSubscriber {
  private readonly logger = new Logger(PulseMetricsStripeSubscriber.name);

  constructor(
    private readonly build: PulseMetricsBuildService,
    private readonly queue: PulseMetricsQueueService,
  ) {}

  @OnEvent(PulseStripeEvents.Synced)
  async synced(e: PulseStripeEvent) {
    try {
      if (!e.objectType || !e.objectId) return;
      if (SHARED_TYPES.has(e.objectType))
        return void (await this.queue.all(e.organizationId));
      if (!CUSTOMER_TYPES.has(e.objectType)) return;
      const customer = await this.build.customerOf(e.objectType, e.objectId);
      if (customer) await this.queue.customer(e.organizationId, customer);
    } catch (err) {
      this.logger.warn(`synced: ${(err as Error).message}`);
    }
  }

  @OnEvent(PulseStripeEvents.Imported)
  async imported(e: PulseStripeEvent) {
    await this.queue
      .all(e.organizationId, true)
      .catch((err) => this.logger.warn(`imported: ${(err as Error).message}`));
  }

  @OnEvent(PulseStripeEvents.Checked)
  async checked(e: PulseStripeEvent) {
    await this.queue
      .all(e.organizationId)
      .catch((err) => this.logger.warn(`checked: ${(err as Error).message}`));
  }

  @OnEvent(PulseStripeEvents.Disconnected)
  async disconnected(e: PulseStripeEvent) {
    await this.build.remove(e.sourceId);
  }
}
