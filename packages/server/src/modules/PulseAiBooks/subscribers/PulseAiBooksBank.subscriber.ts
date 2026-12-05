import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Knex } from 'knex';
import { ClsService } from 'nestjs-cls';
import { events } from '@/common/events/events';
import { PulseAiBooksQueueService } from '../services/PulseAiBooksQueue.service';
import { PulseAiBooksReviewService } from '../services/PulseAiBooksReview.service';
import { PulseAiBooksStoreService } from '../services/PulseAiBooksStore.service';

type Line = { id: number };

/**
 * PulseARR B5: new bank lines are labeled about half a minute after the last one comes in (one run for a whole bank
 * feed sync). Lines labeled or undone from the normal bank screen update the review list.
 */
@Injectable()
export class PulseAiBooksBankSubscriber {
  private readonly logger = new Logger(PulseAiBooksBankSubscriber.name);

  constructor(
    private readonly cls: ClsService,
    private readonly store: PulseAiBooksStoreService,
    private readonly queue: PulseAiBooksQueueService,
    private readonly review: PulseAiBooksReviewService,
  ) {}

  private async queueRun() {
    const organizationId = this.cls.get('organizationId');
    if (!organizationId) return;
    const settings = await this.store.settings();
    if (settings.enabled) await this.queue.label(organizationId);
  }

  @OnEvent(events.cashflow.onTransactionUncategorizedCreated)
  async created() {
    try {
      await this.queueRun();
    } catch (e) {
      this.logger.warn(`new bank line: ${(e as Error).message}`);
    }
  }

  @OnEvent(events.cashflow.onTransactionCategorized)
  async categorized(e: {
    uncategorizedTransactions?: Line[];
    cashflowTransaction?: { creditAccountId?: number };
    trx?: Knex.Transaction;
  }) {
    try {
      const ids = (e.uncategorizedTransactions ?? []).map((t) => t.id);
      if (!ids.length) return;
      await this.review.categorizedElsewhere(
        ids,
        e.cashflowTransaction?.creditAccountId ?? null,
        e.trx,
      );
    } catch (err) {
      this.logger.warn(`categorized: ${(err as Error).message}`);
    }
  }

  @OnEvent(events.cashflow.onTransactionUncategorized)
  async uncategorized(e: {
    oldUncategorizedTransactions?: Line[];
    trx?: Knex.Transaction;
  }) {
    try {
      const ids = (e.oldUncategorizedTransactions ?? []).map((t) => t.id);
      if (!ids.length) return;
      const unseen = await this.review.uncategorizedElsewhere(ids, e.trx);
      if (unseen > 0) await this.queueRun();
    } catch (err) {
      this.logger.warn(`uncategorized: ${(err as Error).message}`);
    }
  }
}
