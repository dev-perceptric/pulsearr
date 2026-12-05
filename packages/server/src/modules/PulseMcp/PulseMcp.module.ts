import { Module } from '@nestjs/common';
import { FinancialSheetCommonModule } from '../FinancialStatements/common/FinancialSheetCommon.module';
import { PulseAnalystModule } from '../PulseAnalyst/PulseAnalyst.module';
import { RolesModule } from '../Roles/Roles.module';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { PulseMcpController } from './PulseMcp.controller';
import { PulseMcpService } from './PulseMcp.service';

/** PulseARR B8: an MCP server so AI assistants can read the books, with the person's own API key. */
@Module({
  imports: [
    TenancyModule,
    RolesModule,
    FinancialSheetCommonModule,
    PulseAnalystModule,
  ],
  controllers: [PulseMcpController],
  providers: [PulseMcpService],
})
export class PulseMcpModule {}
