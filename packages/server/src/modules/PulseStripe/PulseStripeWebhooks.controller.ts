import {
  Controller,
  Headers,
  Post,
  RawBodyRequest,
  Req,
  Res,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { PublicRoute } from '../Auth/guards/jwt.guard';
import { PulseStripeWebhookService } from './services/PulseStripeWebhook.service';

/** PulseARR: the Stripe App's webhook destination (events from connected accounts). */
@Controller('pulse-stripe/webhook')
@ApiExcludeController()
@PublicRoute()
@SkipThrottle()
export class PulseStripeWebhooksController {
  constructor(private readonly webhooks: PulseStripeWebhookService) {}

  @Post('/')
  async handle(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
    @Headers('stripe-signature') signature?: string,
  ) {
    const raw = req.rawBody
      ? req.rawBody.toString('utf8')
      : typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body ?? {});
    const out = await this.webhooks.handle(raw, signature ?? null);
    res.status(out.status).json(out.body);
  }
}
