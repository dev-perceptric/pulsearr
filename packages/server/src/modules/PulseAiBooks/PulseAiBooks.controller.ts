import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClsService } from 'nestjs-cls';
import { PulseAiBooksLabelService } from './services/PulseAiBooksLabel.service';
import { PulseAiBooksQueueService } from './services/PulseAiBooksQueue.service';
import { PulseAiBooksReviewService } from './services/PulseAiBooksReview.service';
import { PulseAiBooksStoreService } from './services/PulseAiBooksStore.service';
import { PulseAiLabelModelService } from './services/PulseAiLabelModel.service';

const toId = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0)
    throw new BadRequestException('A line id is not valid.');
  return n;
};

/** PulseARR B5: AI bookkeeping (labeling bank lines the bank rules miss). */
@Controller('pulse-ai-books')
@ApiTags('PulseARR AI Bookkeeping')
export class PulseAiBooksController {
  constructor(
    private readonly cls: ClsService,
    private readonly store: PulseAiBooksStoreService,
    private readonly models: PulseAiLabelModelService,
    private readonly labeler: PulseAiBooksLabelService,
    private readonly review: PulseAiBooksReviewService,
    private readonly queue: PulseAiBooksQueueService,
  ) {}

  @Get('/')
  @ApiOperation({
    summary: 'Settings, whether Claude can be asked, counts and the last run',
  })
  async overview() {
    const s = await this.store.settings();
    return {
      settings: {
        enabled: s.enabled,
        auto_label: s.autoLabel,
        threshold: s.threshold,
        last_run_at: s.lastRunAt,
        last_error: s.lastError,
      },
      ready: this.models.ready(),
      model: this.models.modelName(),
      counts: await this.store.counts(),
      last_run: await this.store.lastRun(),
    };
  }

  @Post('/settings')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Turn AI bookkeeping on or off, label on its own, and the bar',
  })
  async save(
    @Body() // The app's request interceptor turns snake case keys into camel case (auto_label → autoLabel).
    body: {
      enabled?: boolean;
      autoLabel?: boolean;
      threshold?: number;
    },
  ) {
    let threshold: number | undefined;
    if (body?.threshold !== undefined) {
      threshold = Number(body.threshold);
      if (!Number.isFinite(threshold) || threshold < 0.5 || threshold > 1)
        throw new BadRequestException(
          'The bar must be between 0.5 and 1 (50% and 100%).',
        );
    }
    const before = await this.store.settings();
    const s = await this.store.saveSettings({
      enabled: typeof body?.enabled === 'boolean' ? body.enabled : undefined,
      autoLabel:
        typeof body?.autoLabel === 'boolean' ? body.autoLabel : undefined,
      threshold,
      updatedBy: this.cls.get('userId') ?? null,
    });
    if (s.enabled && !before.enabled)
      await this.queue.label(this.cls.get('organizationId'), true);
    return this.overview();
  }

  @Post('/run')
  @HttpCode(200)
  @ApiOperation({ summary: 'Label new bank lines now' })
  async run() {
    const s = await this.store.settings();
    if (!s.enabled)
      throw new BadRequestException('Turn AI bookkeeping on first.');
    if (!this.models.ready())
      throw new BadRequestException(
        'No Anthropic API key is set on the server (ANTHROPIC_API_KEY).',
      );
    await this.queue.label(this.cls.get('organizationId'), true);
    return { queued: true };
  }

  @Get('/review')
  @ApiOperation({ summary: 'Lines waiting for the user, most sure first' })
  async reviewList() {
    return { lines: await this.store.review() };
  }

  @Get('/labeled')
  @ApiOperation({ summary: 'Lines labeled here, latest first' })
  async labeledList() {
    return { lines: await this.store.labeled() };
  }

  @Post('/accept')
  @HttpCode(200)
  @ApiOperation({ summary: "Accept PulseARR's suggestion for these lines" })
  async accept(@Body() body: { ids?: unknown[] }) {
    if (!Array.isArray(body?.ids) || !body.ids.length || body.ids.length > 500)
      throw new BadRequestException('Send the line ids to accept.');
    const results = await this.review.accept(body.ids.map(toId));
    return { results };
  }

  @Post('/lines/:id/label')
  @HttpCode(200)
  @ApiOperation({ summary: 'Label a line to an account' })
  async label(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { accountId?: unknown },
  ) {
    return this.review.label(id, toId(body?.accountId));
  }

  @Post('/lines/:id/undo')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Undo a labeled line: it goes back to the review list',
  })
  async undo(@Param('id', ParseIntPipe) id: number) {
    return this.review.undo(id);
  }

  @Get('/rule-offers')
  @ApiOperation({ summary: 'Open offers to make a bank rule' })
  async offers() {
    return { offers: await this.store.offers('open') };
  }

  @Post('/rule-offers/:id/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Make the bank rule' })
  async acceptOffer(@Param('id', ParseIntPipe) id: number) {
    return this.review.acceptOffer(id);
  }

  @Post('/rule-offers/:id/dismiss')
  @HttpCode(200)
  @ApiOperation({ summary: 'No thanks' })
  async dismissOffer(@Param('id', ParseIntPipe) id: number) {
    return this.review.dismissOffer(id);
  }
}
