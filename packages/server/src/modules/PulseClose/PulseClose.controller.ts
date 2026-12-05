import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PulseCloseService } from './services/PulseClose.service';

/** PulseARR B6: month-end close. */
@Controller('pulse-close')
@ApiTags('PulseARR Month-End Close')
export class PulseCloseController {
  constructor(private readonly close: PulseCloseService) {}

  @Get('/')
  @ApiOperation({
    summary: 'The last 12 months, the lock, and the month to close next',
  })
  overview() {
    return this.close.overview();
  }

  @Get('/:month')
  @ApiOperation({ summary: 'Run the month-end checks for a month (YYYY-MM)' })
  month(@Param('month') month: string) {
    return this.close.month(month);
  }

  @Post('/:month/lock')
  @HttpCode(200)
  @ApiOperation({ summary: 'Lock the month, when every check passes' })
  lock(@Param('month') month: string) {
    return this.close.close(month);
  }

  @Post('/:month/reopen')
  @HttpCode(200)
  @ApiOperation({ summary: 'Open the last locked month again' })
  reopen(@Param('month') month: string) {
    return this.close.reopen(month);
  }
}
