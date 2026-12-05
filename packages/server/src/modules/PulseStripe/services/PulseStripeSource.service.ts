// PulseARR: a connected Stripe source in the company database. Loads it, calls Stripe as it (its restricted key, or
// its Stripe App access token, refreshed under a row lock), writes Stripe rows, and keeps the backfill state.
// Ported from the old PulseARR app (worker/stripe/source.ts).
//
// Token refresh (stripe_app): Stripe rolls the refresh token on every refresh and the old one stops working, so two
// workers must never refresh at once, and the new pair is saved before the access token is used. The refresh runs in
// one transaction holding SELECT ... FOR UPDATE on the source row; a worker that waited for the lock finds the new
// token and uses it instead of refreshing again. A refresh token Stripe no longer accepts marks the source 'error'.
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Knex } from 'knex';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { isDeadGrant, refreshTokens } from '../lib/oauth';
import { StripeError, stripeClient, type StripeClient } from '../lib/client';
import {
  TABLES,
  dedupe,
  mysqlTime,
  toDbValues,
  upsertSql,
  type Row,
  type TableName,
} from '../lib/rows';
import type { RetryOptions } from '../lib/retry';
import { seal, unseal } from '../lib/seal';
import {
  BackfillState,
  PulseStripeSource,
} from '../models/PulseStripeSource.model';
import { RECONNECT } from '../PulseStripe.constants';
import { WaitError, stopJob } from './errors';

/** Refresh access tokens this long before they run out. */
const REFRESH_EARLY_MS = 5 * 60_000;

/** Overridable in tests: Stripe's fetch, retry waits and the clock. */
export type StripeDeps = {
  fetch?: typeof fetch;
  retry?: RetryOptions;
  now?: () => number;
};

@Injectable()
export class PulseStripeSourceService {
  public deps: StripeDeps = {};

  constructor(
    @Inject(PulseStripeSource.name)
    private readonly sourceModel: TenantModelProxy<typeof PulseStripeSource>,
    private readonly configService: ConfigService,
  ) {}

  public now() {
    return (this.deps.now ?? Date.now)();
  }

  public knex(): Knex {
    return this.sourceModel().knex();
  }

  /** The company's source (one per company), or null. */
  public async current(): Promise<PulseStripeSource | null> {
    return (
      (await this.sourceModel().query().orderBy('id', 'desc').first()) ?? null
    );
  }

  public async load(id: unknown): Promise<PulseStripeSource | null> {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0)
      throw stopJob(`bad source id ${JSON.stringify(id)}`);
    return (await this.sourceModel().query().findById(n)) ?? null;
  }

  public async markError(sourceId: number, message: string) {
    await this.sourceModel()
      .query()
      .patch({ status: 'error', lastError: message.slice(0, 2000) } as any)
      .where('id', sourceId);
  }

  /** Refresh a stripe_app source's tokens under the row lock. `used` is the token Stripe refused (or null). */
  public async refreshToken(
    sourceId: number,
    used: string | null,
  ): Promise<string> {
    const secretKey = this.configService.get<string>('pulseStripe.secretKey');
    const outcome = await this.knex().transaction(async (trx) => {
      const [rows] = await trx.raw(
        'SELECT access_token, refresh_token, token_expires_at FROM PULSE_STRIPE_SOURCES WHERE id = ? FOR UPDATE',
        [sourceId],
      );
      // Raw rows keep the column names as written (snake case).
      const row = rows[0] as
        | {
            access_token: string | null;
            refresh_token: string | null;
            token_expires_at: Date | string | null;
          }
        | undefined;
      if (!row) return { gone: true as const };
      const current = row.access_token ? unseal(row.access_token) : null;
      const expires = row.token_expires_at
        ? new Date(row.token_expires_at).getTime()
        : 0;
      // Another worker refreshed while this one waited for the lock: use its token.
      if (
        current &&
        current !== used &&
        expires > this.now() + REFRESH_EARLY_MS
      )
        return { token: current };
      if (!row.refresh_token) return { dead: true as const };
      try {
        const t = await refreshTokens(unseal(row.refresh_token), secretKey, {
          fetch: this.deps.fetch,
          retry: this.deps.retry,
          now: () => this.now(),
        });
        // Saved (and committed with the transaction) before the access token is used anywhere.
        await trx.raw(
          'UPDATE PULSE_STRIPE_SOURCES SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = ? WHERE id = ?',
          [
            seal(t.accessToken),
            seal(t.refreshToken),
            mysqlTime(new Date(t.expiresAt).toISOString()),
            mysqlTime(new Date(this.now()).toISOString()),
            sourceId,
          ],
        );
        return { token: t.accessToken };
      } catch (e) {
        if (isDeadGrant(e)) return { dead: true as const };
        throw e;
      }
    });
    if ('gone' in outcome) throw stopJob('The Stripe connection was removed');
    if ('dead' in outcome) {
      await this.markError(sourceId, RECONNECT);
      throw stopJob(RECONNECT);
    }
    return outcome.token;
  }

  /** A Stripe client that acts as the source. */
  public client(source: Pick<PulseStripeSource, 'id' | 'kind'>): StripeClient {
    let cached: { token: string; until: number } | null = null;
    const read = async () => {
      const row = await this.sourceModel().query().findById(source.id);
      if (!row) throw stopJob('The Stripe connection was removed');
      return row;
    };
    if (source.kind === 'stripe_key') {
      return stripeClient({
        fetch: this.deps.fetch,
        retry: this.deps.retry,
        auth: {
          token: async () => {
            if (cached) return cached.token;
            const row = await read();
            if (!row.apiKey) throw stopJob('The Stripe connection has no key');
            cached = { token: unseal(row.apiKey), until: Infinity };
            return cached.token;
          },
        },
      });
    }
    return stripeClient({
      fetch: this.deps.fetch,
      retry: this.deps.retry,
      auth: {
        token: async () => {
          if (cached && cached.until > this.now() + REFRESH_EARLY_MS)
            return cached.token;
          const row = await read();
          const expires = row.tokenExpiresAt
            ? new Date(row.tokenExpiresAt).getTime()
            : 0;
          if (row.accessToken && expires > this.now() + REFRESH_EARLY_MS) {
            cached = { token: unseal(row.accessToken), until: expires };
            return cached.token;
          }
          const token = await this.refreshToken(source.id, null);
          cached = { token, until: this.now() + 55 * 60_000 };
          return token;
        },
        refresh: async (used) => {
          const token = await this.refreshToken(source.id, used);
          cached = { token, until: this.now() + 55 * 60_000 };
          return token;
        },
      },
    });
  }

  /**
   * What a Stripe failure means for a job: a 429 that never cleared waits without using an attempt; a key that no
   * longer works marks the source and stops; another 4xx is a mistake that won't change by trying again.
   */
  public async failure(
    source: Pick<PulseStripeSource, 'id' | 'kind'>,
    e: unknown,
    what: string,
  ): Promise<never> {
    if (e instanceof StripeError) {
      if (e.status === 429)
        throw new WaitError(`${what}: Stripe asked us to slow down`, 30_000);
      if (e.status === 401 && source.kind === 'stripe_key') {
        await this.markError(
          source.id,
          'Stripe stopped accepting this key. Add a new one.',
        );
        throw stopJob(`${what}: the key no longer works`);
      }
      if (e.status >= 400 && e.status < 500) {
        await this.sourceModel()
          .query()
          .patch({ lastError: `${what}: ${e.message}`.slice(0, 2000) } as any)
          .where('id', source.id);
        throw stopJob(`${what}: Stripe ${e.status} ${e.message}`);
      }
    }
    throw e;
  }

  /** Upsert rows into one table, as fetched at `fetchedAt` (ISO). Rows without their key are dropped. */
  public async upsertRows(
    sourceId: number,
    table: TableName,
    rows: Row[],
    fetchedAt: string,
  ): Promise<number> {
    const key = TABLES[table].key as readonly string[];
    const clean = dedupe(
      rows.filter((r) =>
        key.every((k) => typeof r[k] === 'string' && r[k] !== ''),
      ),
      [...key],
    );
    for (let i = 0; i < clean.length; i += 200) {
      const batch = clean.slice(i, i + 200);
      await this.knex().raw(
        upsertSql(table, batch.length),
        batch.flatMap((r) => toDbValues(table, sourceId, r, fetchedAt)),
      );
    }
    return clean.length;
  }

  /** Merge one object type's state into the source's backfill, under the row lock so two jobs both land. */
  public async saveState(
    sourceId: number,
    object: string,
    state: BackfillState,
  ): Promise<Record<string, BackfillState> | null> {
    return this.knex().transaction(async (trx) => {
      const [rows] = await trx.raw(
        'SELECT backfill FROM PULSE_STRIPE_SOURCES WHERE id = ? FOR UPDATE',
        [sourceId],
      );
      if (!rows[0]) return null;
      const raw = rows[0].backfill;
      const current = (typeof raw === 'string' ? JSON.parse(raw) : raw) ?? {};
      const next = { ...current, [object]: state };
      await trx.raw(
        'UPDATE PULSE_STRIPE_SOURCES SET backfill = ?, updated_at = ? WHERE id = ?',
        [
          JSON.stringify(next),
          mysqlTime(new Date(this.now()).toISOString()),
          sourceId,
        ],
      );
      return next;
    });
  }
}
