import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClsService } from 'nestjs-cls';
import {
  PulseStripeBooksDto,
  PulseStripeCallbackDto,
  PulseStripeKeyDto,
} from './dtos/PulseStripe.dto';
import { PulseStripeBooksService } from './services/PulseStripeBooks.service';
import { PulseStripeConnectService } from './services/PulseStripeConnect.service';
import { PulseStripeQueueService } from './services/PulseStripeQueue.service';

/** PulseARR: Settings → Stripe. */
@Controller('pulse-stripe')
@ApiTags('PulseARR Stripe')
export class PulseStripeController {
  constructor(
    private readonly connect: PulseStripeConnectService,
    private readonly books: PulseStripeBooksService,
    private readonly queue: PulseStripeQueueService,
    private readonly cls: ClsService,
  ) {}

  @Get('/')
  @ApiOperation({
    summary: 'The Stripe connection, its import progress and row counts',
  })
  status() {
    return this.connect.status();
  }

  @Post('/connect')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Start the Stripe App install: returns the Stripe URL and a nonce for this browser',
  })
  start() {
    return this.connect.connectUrl();
  }

  @Post('/callback')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Finish the Stripe App install with the code Stripe sent back',
  })
  callback(@Body() body: PulseStripeCallbackDto) {
    return this.connect.callback(body.code, body.state, body.nonce);
  }

  @Post('/key')
  @HttpCode(200)
  @ApiOperation({ summary: 'Connect with a read-only restricted key' })
  key(@Body() body: PulseStripeKeyDto) {
    return this.connect.saveKey(body.key);
  }

  @Delete('/')
  @ApiOperation({ summary: 'Disconnect Stripe and delete its rows' })
  disconnect() {
    return this.connect.disconnect();
  }

  @Get('/books')
  @ApiOperation({
    summary:
      'B2: the books settings, the last booking and the check against Stripe',
  })
  booksStatus() {
    return this.books.settings();
  }

  @Put('/books')
  @ApiOperation({ summary: 'B2: save the books settings, then book' })
  async saveBooks(@Body() body: PulseStripeBooksDto) {
    const out = await this.books.save(body);
    if ((out as { enabled?: boolean }).enabled)
      await this.queue.book(this.cls.get('organizationId'), true);
    return out;
  }

  @Post('/books/run')
  @HttpCode(200)
  @ApiOperation({ summary: 'B2: book now' })
  async bookNow() {
    const s = await this.books.settings();
    if (!(s as { enabled?: boolean }).enabled) return s;
    await this.queue.book(this.cls.get('organizationId'), true);
    return { ...s, queued: true };
  }
}
