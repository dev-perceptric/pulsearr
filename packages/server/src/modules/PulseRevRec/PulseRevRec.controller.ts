import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClsService } from 'nestjs-cls';
import { PulseRevRecPostService } from './services/PulseRevRecPost.service';
import { PulseRevRecQueueService } from './services/PulseRevRecQueue.service';
import { PulseRevRecReadService } from './services/PulseRevRecRead.service';

/** PulseARR B4: revenue recognition settings, journals and reports. */
@Controller('pulse-rev-rec')
@ApiTags('PulseARR Revenue Recognition')
export class PulseRevRecController {
  constructor(
    private readonly read: PulseRevRecReadService,
    private readonly post: PulseRevRecPostService,
    private readonly queue: PulseRevRecQueueService,
    private readonly cls: ClsService,
  ) {}

  @Get('/')
  @ApiOperation({
    summary:
      'Settings, the books check, and billed, earned and deferred revenue month by month',
  })
  async overview() {
    return {
      settings: await this.post.settings(),
      summary: await this.read.summary(),
    };
  }

  @Get('/deferred')
  @ApiOperation({
    summary: 'Deferred revenue by customer at the end of a month',
  })
  deferred(@Query('month') month?: string) {
    return this.read.deferred(month);
  }

  @Get('/waterfall')
  @ApiOperation({
    summary: 'Revenue by month of billing (rows) and month earned (columns)',
  })
  waterfall(@Query('from') from?: string, @Query('to') to?: string) {
    return this.read.waterfall(from, to);
  }

  @Post('/settings')
  @HttpCode(200)
  @ApiOperation({ summary: 'Turn revenue recognition on or off' })
  async save(
    // The app's request interceptor turns snake case keys into camel case (deferred_account_id → deferredAccountId).
    @Body() body: { enabled?: boolean; deferredAccountId?: number | null },
  ) {
    const settings = await this.post.save({
      enabled: typeof body?.enabled === 'boolean' ? body.enabled : undefined,
      deferredAccountId:
        body?.deferredAccountId === undefined
          ? undefined
          : body.deferredAccountId == null
            ? null
            : Number(body.deferredAccountId),
    });
    if (settings.connected && (settings as { enabled?: boolean }).enabled)
      await this.queue.all(this.cls.get('organizationId'), true);
    return settings;
  }

  @Post('/run')
  @HttpCode(200)
  @ApiOperation({ summary: 'Build the schedules and post the journals now' })
  async run() {
    await this.queue.all(this.cls.get('organizationId'), true);
    return { queued: true };
  }
}
