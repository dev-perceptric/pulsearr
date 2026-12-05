import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { BankingMatchingModule } from '../BankingMatching/BankingMatching.module';
import { BankingTransactionsModule } from '../BankingTransactions/BankingTransactions.module';
import { ManualJournalsModule } from '../ManualJournals/ManualJournals.module';
import { InjectSystemModel } from '../System/SystemModels/SystemModels.module';
import { TransactionsLockingModule } from '../TransactionsLocking/TransactionsLocking.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { RegisterTenancyModel } from '../Tenancy/TenancyModels/Tenancy.module';
import { PulseStripeAccount } from './models/PulseStripeAccount.model';
import { PulseStripeSource } from './models/PulseStripeSource.model';
import { PulseStripeController } from './PulseStripe.controller';
import { PULSE_STRIPE_QUEUE } from './PulseStripe.constants';
import { PulseStripeWebhooksController } from './PulseStripeWebhooks.controller';
import { PulseStripeProcessor } from './processors/PulseStripe.processor';
import { PulseStripeBackfillService } from './services/PulseStripeBackfill.service';
import { PulseStripeBooksService } from './services/PulseStripeBooks.service';
import { PulseStripeBootstrapService } from './services/PulseStripeBootstrap.service';
import { PulseStripeConnectService } from './services/PulseStripeConnect.service';
import { PulseStripeQueueService } from './services/PulseStripeQueue.service';
import { PulseStripeSourceService } from './services/PulseStripeSource.service';
import { PulseStripeStoreService } from './services/PulseStripeStore.service';
import { PulseStripeSyncService } from './services/PulseStripeSync.service';
import { PulseStripeWebhookService } from './services/PulseStripeWebhook.service';
import { PulseStripeBankFeedSubscriber } from './subscribers/PulseStripeBankFeed.subscriber';

/** PulseARR B1: Stripe connect, history import and live sync. B2: Stripe activity into the books. */
@Module({
  imports: [
    RegisterTenancyModel(PulseStripeSource),
    TenancyModule,
    ManualJournalsModule,
    // PulseARR B6: journals in locked months are left alone.
    TransactionsLockingModule,
    BankingMatchingModule,
    BankingTransactionsModule,
    BullModule.registerQueue({ name: PULSE_STRIPE_QUEUE }),
    BullBoardModule.forFeature({
      name: PULSE_STRIPE_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PulseStripeController, PulseStripeWebhooksController],
  providers: [
    InjectSystemModel(PulseStripeAccount),
    PulseStripeSourceService,
    PulseStripeStoreService,
    PulseStripeQueueService,
    PulseStripeBackfillService,
    PulseStripeSyncService,
    PulseStripeWebhookService,
    PulseStripeConnectService,
    PulseStripeProcessor,
    PulseStripeBootstrapService,
    PulseStripeBooksService,
    PulseStripeBankFeedSubscriber,
  ],
  exports: [PulseStripeSourceService, PulseStripeBooksService],
})
export class PulseStripeModule {}
