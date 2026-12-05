import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ManualJournalsModule } from '../ManualJournals/ManualJournals.module';
import { PulseStripeAccount } from '../PulseStripe/models/PulseStripeAccount.model';
import { PulseStripeModule } from '../PulseStripe/PulseStripe.module';
import { InjectSystemModel } from '../System/SystemModels/SystemModels.module';
import { TransactionsLockingModule } from '../TransactionsLocking/TransactionsLocking.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { PulseRevRecController } from './PulseRevRec.controller';
import { PULSE_REV_REC_QUEUE } from './PulseRevRec.constants';
import {
  PulseRevRecBootstrap,
  PulseRevRecProcessor,
} from './processors/PulseRevRec.processor';
import { PulseRevRecBuildService } from './services/PulseRevRecBuild.service';
import { PulseRevRecPostService } from './services/PulseRevRecPost.service';
import { PulseRevRecQueueService } from './services/PulseRevRecQueue.service';
import { PulseRevRecReadService } from './services/PulseRevRecRead.service';
import { PulseRevRecStripeSubscriber } from './subscribers/PulseRevRecStripe.subscriber';

/** PulseARR B4: revenue recognition (schedules from Stripe invoices, monthly deferred revenue journals, reports). */
@Module({
  imports: [
    TenancyModule,
    PulseStripeModule,
    ManualJournalsModule,
    // PulseARR B6: journals in locked months are left alone.
    TransactionsLockingModule,
    BullModule.registerQueue({ name: PULSE_REV_REC_QUEUE }),
    BullBoardModule.forFeature({
      name: PULSE_REV_REC_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PulseRevRecController],
  providers: [
    InjectSystemModel(PulseStripeAccount),
    PulseRevRecBuildService,
    PulseRevRecReadService,
    PulseRevRecPostService,
    PulseRevRecQueueService,
    PulseRevRecProcessor,
    PulseRevRecBootstrap,
    PulseRevRecStripeSubscriber,
  ],
  // PulseARR B7: the analyst reads deferred revenue through PulseRevRecReadService.
  exports: [PulseRevRecPostService, PulseRevRecReadService],
})
export class PulseRevRecModule {}
