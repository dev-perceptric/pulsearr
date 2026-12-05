import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClsService } from 'nestjs-cls';
import { PulseMetricsQueueService } from './services/PulseMetricsQueue.service';
import { PulseMetricsReadService } from './services/PulseMetricsRead.service';

/** PulseARR B3: SaaS metrics for the home dashboard and the customer pages. */
@Controller('pulse-metrics')
@ApiTags('PulseARR Metrics')
export class PulseMetricsController {
  constructor(
    private readonly read: PulseMetricsReadService,
    private readonly queue: PulseMetricsQueueService,
    private readonly cls: ClsService,
  ) {}

  @Get('/')
  @ApiOperation({
    summary:
      'Every SaaS metric over a window and the one before it, 12 months of MRR, and cash, burn and runway',
  })
  overview(@Query('from') from?: string, @Query('to') to?: string) {
    return this.read.overview(from, to);
  }

  @Get('/customers')
  @ApiOperation({ summary: 'Customers by MRR, largest first' })
  customers(@Query('search') search?: string, @Query('page') page?: string) {
    return this.read.customers(search ?? '', Number(page) || 1);
  }

  @Get('/customers/:id')
  @ApiOperation({
    summary: "One customer's MRR history, movements and subscriptions",
  })
  customer(@Param('id') id: string) {
    return this.read.customer(id);
  }

  @Post('/rebuild')
  @HttpCode(200)
  @ApiOperation({ summary: 'Build the metrics again now' })
  async rebuild() {
    await this.queue.all(this.cls.get('organizationId'), true);
    return { queued: true };
  }
}
