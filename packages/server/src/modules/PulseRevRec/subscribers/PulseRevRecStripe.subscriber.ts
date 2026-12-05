import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  PulseStripeEvent,
  PulseStripeEvents,
} from '@/modules/PulseStripe/PulseStripe.constants';
import { PulseRevRecBuildService } from '../services/PulseRevRecBuild.service';
import { PulseRevRecQueueService } from '../services/PulseRevRecQueue.service';

/** Object types whose changes move one customer's revenue schedule. */
const CUSTOMER_TYPES = new Set([
  'customer',
  'subscription',
  'invoice',
  'charge',
  'refund',
]);

/** PulseARR B4: build the revenue schedules again when Stripe data changes. */
@Injectable()
export class PulseRevRecStripeSubscriber {
  private readonly logger = new Logger(PulseRevRecStripeSubscriber.name);

  constructor(
    private readonly build: PulseRevRecBuildService,
    private readonly queue: PulseRevRecQueueService,
  ) {}

  @OnEvent(PulseStripeEvents.Synced)
  async synced(e: PulseStripeEvent) {
    try {
      if (!e.objectType || !e.objectId || !CUSTOMER_TYPES.has(e.objectType))
        return;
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
