// PulseARR: Stripe App webhooks. One endpoint for every company: the event's account (and live or test mode) says
// which companies it belongs to, through the system table pulse_stripe_accounts. For each, the event is stored once
// (two copies of one event store one row) and a sync of its object is queued; the sync fetches the object fresh, so
// events that arrive twice or out of order end in the same rows.
//
// account.application.deauthorized: the person removed the app in Stripe. The source is marked so they reconnect.
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClsService } from 'nestjs-cls';
import { TenantModel } from '@/modules/System/models/TenantModel';
import { parseEvent, verifySignature } from '../lib/webhook';
import { PulseStripeAccount } from '../models/PulseStripeAccount.model';
import { RECONNECT } from '../PulseStripe.constants';
import { PulseStripeSourceService } from './PulseStripeSource.service';
import { PulseStripeSyncService } from './PulseStripeSync.service';

export type WebhookResult = {
  status: number;
  body: { received: boolean; error?: string; companies?: number };
};

@Injectable()
export class PulseStripeWebhookService {
  private readonly logger = new Logger(PulseStripeWebhookService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly configService: ConfigService,
    private readonly sources: PulseStripeSourceService,
    private readonly sync: PulseStripeSyncService,
    @Inject(PulseStripeAccount.name)
    private readonly accountModel: typeof PulseStripeAccount,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
  ) {}

  public async handle(
    rawBody: string,
    signature: string | null,
  ): Promise<WebhookResult> {
    const secret =
      this.configService.get<string>('pulseStripe.webhookSecret') ?? '';
    if (!secret)
      return {
        status: 503,
        body: { received: false, error: 'Webhooks are not set up' },
      };
    try {
      verifySignature(rawBody, signature, secret);
    } catch (e) {
      return {
        status: 400,
        body: { received: false, error: (e as Error).message },
      };
    }
    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: { received: false, error: 'Not JSON' } };
    }
    const event = parseEvent(json);
    if (!event)
      return {
        status: 400,
        body: { received: false, error: 'Not a Stripe event' },
      };
    if (!event.account)
      return { status: 200, body: { received: true, companies: 0 } };

    const links = await this.accountModel
      .query()
      .where({ accountId: event.account, livemode: event.livemode });
    let companies = 0;
    for (const link of links) {
      const tenant = await this.tenantModel.query().findById(link.tenantId);
      if (!tenant?.organizationId || !tenant.initializedAt) continue;
      // Each company's database is chosen by the organization id in CLS.
      this.cls.set('organizationId', tenant.organizationId);
      const source = await this.sources.current();
      if (
        !source ||
        source.accountId !== event.account ||
        !!source.livemode !== event.livemode
      )
        continue;
      companies++;
      if (event.type === 'account.application.deauthorized') {
        await this.sources.markError(source.id, RECONNECT);
        continue;
      }
      await this.sync.recordEvents(tenant.organizationId, source, [
        json as Record<string, unknown>,
      ]);
    }
    if (!companies)
      this.logger.debug(
        `No company for ${event.account} (${event.livemode ? 'live' : 'test'})`,
      );
    return { status: 200, body: { received: true, companies } };
  }
}
