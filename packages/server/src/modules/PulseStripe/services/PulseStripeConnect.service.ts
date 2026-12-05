// PulseARR: connecting and disconnecting Stripe for the current company.
//
// Stripe App (one click): connectUrl() seals the company, the user and a fresh nonce into the install state. The
// browser keeps the nonce (sessionStorage), goes to Stripe, and Stripe sends it back to the webapp's callback page
// with ?code&state. That page posts code, state and nonce here; callback() opens the state, checks it was made for
// this company and user in this browser, trades the code for tokens and saves the source.
//
// Restricted key: saveKey() checks the key reads the account and can't make changes (lib/keys.ts), then saves it.
//
// Either way, the source starts 'importing' with one backfill job per object type, and the system table
// pulse_stripe_accounts records which company the Stripe account belongs to, so webhooks find it.
// Disconnect deletes every Stripe row, event, the source and that record. Booked journals (B2) stay.
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ClsService } from 'nestjs-cls';
import { TenantModel } from '@/modules/System/models/TenantModel';
import { BACKFILL_OBJECTS, OLDER_INVOICES } from '../lib';
import { stripeClient } from '../lib/client';
import { PulseStripeEvent, PulseStripeEvents } from '../PulseStripe.constants';
import { KeyCheckError, accountName, checkRestrictedKey } from '../lib/keys';
import {
  StateError,
  exchangeCode,
  installUrl,
  newNonce,
  openState,
  sealState,
} from '../lib/oauth';
import { TABLES } from '../lib/rows';
import { seal } from '../lib/seal';
import { PulseStripeAccount } from '../models/PulseStripeAccount.model';
import { PulseStripeSource } from '../models/PulseStripeSource.model';
import { PulseStripeQueueService } from './PulseStripeQueue.service';
import { PulseStripeSourceService } from './PulseStripeSource.service';

type NewSource = {
  kind: PulseStripeSource['kind'];
  accountId: string;
  accountName: string | null;
  livemode: boolean;
  currency: string | null;
  apiKey?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: number;
};

const COUNTED = [
  'customers',
  'subscriptions',
  'invoices',
  'charges',
  'refunds',
  'disputes',
  'payouts',
  'balance_transactions',
] as const;

@Injectable()
export class PulseStripeConnectService {
  constructor(
    private readonly cls: ClsService,
    private readonly configService: ConfigService,
    private readonly sources: PulseStripeSourceService,
    private readonly queue: PulseStripeQueueService,
    @Inject(PulseStripeAccount.name)
    private readonly accountModel: typeof PulseStripeAccount,
    @Inject(TenantModel.name)
    private readonly tenantModel: typeof TenantModel,
    private readonly events: EventEmitter2,
  ) {}

  private org(): string {
    return String(this.cls.get('organizationId'));
  }

  private user(): string {
    return String(this.cls.get('userId'));
  }

  private appReady() {
    const c = this.configService.get('pulseStripe');
    return !!(c?.appClientId && c?.secretKey);
  }

  private redirectUri() {
    const base = (
      this.configService.get<string>('app.baseUrl') ||
      'https://app.pulsearr.com'
    ).replace(/\/+$/, '');
    return `${base}/preferences/stripe/callback`;
  }

  public async status() {
    const source = await this.sources.current();
    if (!source) return { connected: false, app_available: this.appReady() };
    const knex = this.sources.knex();
    const counts: Record<string, number> = {};
    for (const name of COUNTED) {
      const [row] = await knex(TABLES[name].table)
        .where('source_id', source.id)
        .count({ n: '*' });
      counts[name] = Number(row?.n ?? 0);
    }
    const backfill = source.backfill ?? {};
    const steps = [...BACKFILL_OBJECTS, OLDER_INVOICES];
    return {
      connected: true,
      app_available: this.appReady(),
      source: {
        kind: source.kind,
        account_id: source.accountId,
        account_name: source.accountName,
        livemode: !!source.livemode,
        currency: source.currency,
        status: source.status,
        last_error: source.lastError,
        last_synced_at: source.lastSyncedAt,
        last_event_at: source.lastEventAt,
        connected_at: source.createdAt,
        import: {
          done: steps.filter((s) => backfill[s]?.done).length,
          total: steps.length,
          steps: Object.fromEntries(
            steps.map((s) => [
              s,
              { done: !!backfill[s]?.done, count: backfill[s]?.count ?? 0 },
            ]),
          ),
        },
      },
      counts,
    };
  }

  public connectUrl() {
    const c = this.configService.get('pulseStripe');
    if (!this.appReady())
      throw new ServiceUnavailableException(
        'The Stripe App is not set up. Use a restricted key.',
      );
    const nonce = newNonce();
    const state = sealState({
      organizationId: this.org(),
      userId: this.user(),
      nonce,
    });
    return {
      url: installUrl(
        c.appClientId,
        this.redirectUri(),
        state,
        c.appTestLink || undefined,
      ),
      nonce,
    };
  }

  public async callback(code: string, state: string, nonce: string) {
    const secretKey = this.configService.get<string>('pulseStripe.secretKey');
    if (!this.appReady())
      throw new ServiceUnavailableException('The Stripe App is not set up.');
    let opened;
    try {
      opened = openState(state, nonce);
    } catch (e) {
      if (e instanceof StateError)
        throw new BadRequestException(
          `${e.message}. Start again from Settings.`,
        );
      throw e;
    }
    if (opened.organizationId !== this.org() || opened.userId !== this.user())
      throw new BadRequestException(
        'This link was started by another company or user. Start again from Settings.',
      );
    await this.ensureNone();
    const tokens = await exchangeCode(code, secretKey, {
      fetch: this.sources.deps.fetch,
      retry: this.sources.deps.retry,
    });
    const account = await stripeClient({
      auth: tokens.accessToken,
      fetch: this.sources.deps.fetch,
      retry: this.sources.deps.retry,
    }).get('/v1/account');
    return this.create({
      kind: 'stripe_app',
      accountId: tokens.accountId,
      accountName: accountName(account),
      livemode: tokens.livemode,
      currency:
        typeof account.default_currency === 'string'
          ? account.default_currency
          : null,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiresAt: tokens.expiresAt,
    });
  }

  public async saveKey(key: string) {
    await this.ensureNone();
    let checked;
    try {
      checked = await checkRestrictedKey(key, {
        fetch: this.sources.deps.fetch,
        retry: this.sources.deps.retry,
      });
    } catch (e) {
      if (e instanceof KeyCheckError) throw new BadRequestException(e.message);
      throw e;
    }
    return this.create({ kind: 'stripe_key', ...checked, apiKey: key });
  }

  private async ensureNone() {
    if (await this.sources.current())
      throw new ConflictException(
        'Stripe is already connected. Disconnect it first.',
      );
  }

  private async create(s: NewSource) {
    const organizationId = this.org();
    const tenant = await this.tenantModel.query().findOne({ organizationId });
    if (!tenant) throw new BadRequestException('Company not found');
    const now = new Date(this.sources.now());
    const [id] = await this.sources
      .knex()('pulse_stripe_sources')
      .insert({
        kind: s.kind,
        account_id: s.accountId,
        account_name: s.accountName,
        livemode: s.livemode,
        currency: s.currency,
        status: 'importing',
        api_key: s.apiKey ? seal(s.apiKey) : null,
        access_token: s.accessToken ? seal(s.accessToken) : null,
        refresh_token: s.refreshToken ? seal(s.refreshToken) : null,
        token_expires_at: s.tokenExpiresAt ? new Date(s.tokenExpiresAt) : null,
        backfill: JSON.stringify({}),
        connected_by: Number(this.user()) || null,
        created_at: now,
        updated_at: now,
      });
    const link = {
      accountId: s.accountId,
      livemode: s.livemode,
      tenantId: tenant.id,
    };
    if (!(await this.accountModel.query().findOne(link)))
      await this.accountModel.query().insert(link);
    for (const object of BACKFILL_OBJECTS)
      await this.queue.backfill(organizationId, id, object);
    return this.status();
  }

  public async disconnect() {
    const source = await this.sources.current();
    if (!source) return { connected: false, app_available: this.appReady() };
    const knex = this.sources.knex();
    for (const spec of Object.values(TABLES))
      await knex(spec.table).where('source_id', source.id).delete();
    await knex('pulse_stripe_events').where('source_id', source.id).delete();
    // B2: the journals stay (they are the company's books); only the record of what was booked goes.
    await knex('pulse_stripe_bookings').where('source_id', source.id).delete();
    // B3: the metrics built from these rows go too.
    await this.events.emitAsync(PulseStripeEvents.Disconnected, {
      organizationId: this.org(),
      sourceId: source.id,
    } satisfies PulseStripeEvent);
    await knex('pulse_stripe_sources').where('id', source.id).delete();
    const tenant = await this.tenantModel
      .query()
      .findOne({ organizationId: this.org() });
    if (tenant)
      await this.accountModel.query().delete().where({
        accountId: source.accountId,
        livemode: !!source.livemode,
        tenantId: tenant.id,
      });
    return { connected: false, app_available: this.appReady() };
  }
}
