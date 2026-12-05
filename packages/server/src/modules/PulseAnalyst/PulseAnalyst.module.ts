import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { aiModelProvider } from '../AiAssistant/providers/ai-model.provider';
import { FinancialSheetCommonModule } from '../FinancialStatements/common/FinancialSheetCommon.module';
import { PulseCloseModule } from '../PulseClose/PulseClose.module';
import { PulseMetricsModule } from '../PulseMetrics/PulseMetrics.module';
import { PulseRevRecModule } from '../PulseRevRec/PulseRevRec.module';
import { PulseStripeModule } from '../PulseStripe/PulseStripe.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { PULSE_ANALYST_QUEUE } from './PulseAnalyst.constants';
import { PulseAnalystController } from './PulseAnalyst.controller';
import {
  PulseAnalystBootstrap,
  PulseAnalystProcessor,
} from './processors/PulseAnalyst.processor';
import { PulseAnalystDataService } from './services/PulseAnalystData.service';
import { PulseAnalystNotesService } from './services/PulseAnalystNotes.service';
import { PulseAnalystQueueService } from './services/PulseAnalystQueue.service';
import { PulseAnalystToolsService } from './tools/PulseAnalystTools.service';

/**
 * PulseARR B7: Pulse, the analyst. Read-only tools for the AI assistant (the AiAssistant module imports this one),
 * and a monthly "what changed" note. Every number comes from a query.
 */
@Module({
  imports: [
    TenancyModule,
    FinancialSheetCommonModule,
    PulseStripeModule,
    PulseMetricsModule,
    PulseRevRecModule,
    PulseCloseModule,
    BullModule.registerQueue({ name: PULSE_ANALYST_QUEUE }),
    BullBoardModule.forFeature({
      name: PULSE_ANALYST_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PulseAnalystController],
  providers: [
    aiModelProvider,
    PulseAnalystDataService,
    PulseAnalystNotesService,
    PulseAnalystQueueService,
    PulseAnalystToolsService,
    PulseAnalystProcessor,
    PulseAnalystBootstrap,
  ],
  exports: [PulseAnalystToolsService, PulseAnalystDataService],
})
export class PulseAnalystModule {}
