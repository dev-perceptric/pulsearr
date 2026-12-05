import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { InjectSystemModel } from '../System/SystemModels/SystemModels.module';
import { RegisterTenancyModel } from '../Tenancy/TenancyModels/Tenancy.module';
import { PulseStripeAccount } from './models/PulseStripeAccount.model';
import { PulseStripeSource } from './models/PulseStripeSource.model';
import { PulseStripeController } from './PulseStripe.controller';
import { PULSE_STRIPE_QUEUE } from './PulseStripe.constants';
import { PulseStripeWebhooksController } from './PulseStripeWebhooks.controller';
import { PulseStripeProcessor } from './processors/PulseStripe.processor';
import { PulseStripeBackfillService } from './services/PulseStripeBackfill.service';
import { PulseStripeBootstrapService } from './services/PulseStripeBootstrap.service';
import { PulseStripeConnectService } from './services/PulseStripeConnect.service';
import { PulseStripeQueueService } from './services/PulseStripeQueue.service';
import { PulseStripeSourceService } from './services/PulseStripeSource.service';
import { PulseStripeStoreService } from './services/PulseStripeStore.service';
import { PulseStripeSyncService } from './services/PulseStripeSync.service';
import { PulseStripeWebhookService } from './services/PulseStripeWebhook.service';

/** PulseARR B1: Stripe connect, history import and live sync. */
@Module({
  imports: [
    RegisterTenancyModel(PulseStripeSource),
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
  ],
  exports: [PulseStripeSourceService],
})
export class PulseStripeModule {}
