import { Body, Controller, Delete, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  PulseStripeCallbackDto,
  PulseStripeKeyDto,
} from './dtos/PulseStripe.dto';
import { PulseStripeConnectService } from './services/PulseStripeConnect.service';

/** PulseARR: Settings → Stripe. */
@Controller('pulse-stripe')
@ApiTags('PulseARR Stripe')
export class PulseStripeController {
  constructor(private readonly connect: PulseStripeConnectService) {}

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
}
