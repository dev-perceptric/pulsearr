import { Module } from '@nestjs/common';
import { PulseRevRecModule } from '../PulseRevRec/PulseRevRec.module';
import { PulseStripeModule } from '../PulseStripe/PulseStripe.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { TransactionsLockingModule } from '../TransactionsLocking/TransactionsLocking.module';
import { PulseCloseController } from './PulseClose.controller';
import { PulseCloseService } from './services/PulseClose.service';
import { PulseCloseChecksService } from './services/PulseCloseChecks.service';

/** PulseARR B6: month-end close. A checklist of automatic checks; when they all pass, one click locks the month. */
@Module({
  imports: [
    TenancyModule,
    TransactionsLockingModule,
    PulseStripeModule,
    PulseRevRecModule,
  ],
  controllers: [PulseCloseController],
  providers: [PulseCloseChecksService, PulseCloseService],
  exports: [PulseCloseService],
})
export class PulseCloseModule {}
