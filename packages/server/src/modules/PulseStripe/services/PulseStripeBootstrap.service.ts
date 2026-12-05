import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { PulseStripeQueueService } from './PulseStripeQueue.service';

/** PulseARR: sets up the repeating Stripe scans (event poll every 5 minutes, nightly check) when the server starts. */
@Injectable()
export class PulseStripeBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PulseStripeBootstrapService.name);

  constructor(private readonly queue: PulseStripeQueueService) {}

  async onApplicationBootstrap() {
    try {
      await this.queue.schedule();
    } catch (e) {
      this.logger.error(
        `Could not schedule the Stripe scans: ${(e as Error).message}`,
      );
    }
  }
}
