import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ClsService } from 'nestjs-cls';
import { events } from '@/common/events/events';
import { PulseStripeQueueService } from '../services/PulseStripeQueue.service';
import { PulseStripeSourceService } from '../services/PulseStripeSource.service';

/** B2: a new bank feed line may be a Stripe payout's deposit, so book (which also matches payouts). */
@Injectable()
export class PulseStripeBankFeedSubscriber {
  private readonly logger = new Logger(PulseStripeBankFeedSubscriber.name);

  constructor(
    private readonly cls: ClsService,
    private readonly sources: PulseStripeSourceService,
    private readonly queue: PulseStripeQueueService,
  ) {}

  @OnEvent(events.cashflow.onTransactionUncategorizedCreated)
  async handle({
    uncategorizedTransaction,
  }: {
    uncategorizedTransaction?: { amount?: number };
  }) {
    try {
      if (
        !uncategorizedTransaction ||
        !(Number(uncategorizedTransaction.amount) > 0)
      )
        return;
      const organizationId = this.cls.get('organizationId');
      if (!organizationId) return;
      const source = await this.sources.current();
      if (!source?.books?.enabled) return;
      await this.queue.book(organizationId);
    } catch (e) {
      this.logger.warn(`bank feed: ${(e as Error).message}`);
    }
  }
}
