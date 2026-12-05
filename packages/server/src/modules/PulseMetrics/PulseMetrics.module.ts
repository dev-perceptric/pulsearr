import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PulseStripeAccount } from '../PulseStripe/models/PulseStripeAccount.model';
import { PulseStripeModule } from '../PulseStripe/PulseStripe.module';
import { InjectSystemModel } from '../System/SystemModels/SystemModels.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { PulseFxRate } from './models/PulseFxRate.model';
import { PulseMetricsController } from './PulseMetrics.controller';
import { PULSE_METRICS_QUEUE } from './PulseMetrics.constants';
import {
  PulseMetricsBootstrap,
  PulseMetricsProcessor,
} from './processors/PulseMetrics.processor';
import { PulseFxService } from './services/PulseFx.service';
import { PulseMetricsBuildService } from './services/PulseMetricsBuild.service';
import { PulseMetricsQueueService } from './services/PulseMetricsQueue.service';
import { PulseMetricsReadService } from './services/PulseMetricsRead.service';
import { PulseMetricsStripeSubscriber } from './subscribers/PulseMetricsStripe.subscriber';

/** PulseARR B3: SaaS metrics from Stripe (MRR engine, daily totals, dashboard, customer pages). */
@Module({
  imports: [
    TenancyModule,
    PulseStripeModule,
    BullModule.registerQueue({ name: PULSE_METRICS_QUEUE }),
    BullBoardModule.forFeature({
      name: PULSE_METRICS_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PulseMetricsController],
  providers: [
    InjectSystemModel(PulseFxRate),
    InjectSystemModel(PulseStripeAccount),
    PulseFxService,
    PulseMetricsBuildService,
    PulseMetricsReadService,
    PulseMetricsQueueService,
    PulseMetricsProcessor,
    PulseMetricsBootstrap,
    PulseMetricsStripeSubscriber,
  ],
  // PulseARR B7: the analyst reads the metrics.
  exports: [PulseMetricsReadService],
})
export class PulseMetricsModule {}
