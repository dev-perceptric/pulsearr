import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { BankingCategorizeModule } from '../BankingCategorize/BankingCategorize.module';
import { BankingTransactionsRegonizeModule } from '../BankingTranasctionsRegonize/BankingTransactionsRegonize.module';
import { BankRulesModule } from '../BankRules/BankRules.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { PulseAiBooksController } from './PulseAiBooks.controller';
import { PULSE_AI_BOOKS_QUEUE } from './PulseAiBooks.constants';
import { PulseAiBooksProcessor } from './processors/PulseAiBooks.processor';
import { PulseAiBooksLabelService } from './services/PulseAiBooksLabel.service';
import { PulseAiBooksQueueService } from './services/PulseAiBooksQueue.service';
import { PulseAiBooksReviewService } from './services/PulseAiBooksReview.service';
import { PulseAiBooksStoreService } from './services/PulseAiBooksStore.service';
import { PulseAiLabelModelService } from './services/PulseAiLabelModel.service';
import { PulseAiBooksBankSubscriber } from './subscribers/PulseAiBooksBank.subscriber';

/** PulseARR B5: AI bookkeeping. Claude Haiku labels the bank lines the bank rules miss. */
@Module({
  imports: [
    TenancyModule,
    BankingCategorizeModule,
    BankingTransactionsRegonizeModule,
    BankRulesModule,
    BullModule.registerQueue({ name: PULSE_AI_BOOKS_QUEUE }),
    BullBoardModule.forFeature({
      name: PULSE_AI_BOOKS_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PulseAiBooksController],
  providers: [
    PulseAiLabelModelService,
    PulseAiBooksStoreService,
    PulseAiBooksQueueService,
    PulseAiBooksLabelService,
    PulseAiBooksReviewService,
    PulseAiBooksProcessor,
    PulseAiBooksBankSubscriber,
  ],
})
export class PulseAiBooksModule {}
