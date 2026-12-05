// PulseARR: keeping a source current. Ported from the old PulseARR app (worker/stripe/sync.ts).
//
//   syncObject   Fetch the object fresh from Stripe (never the event's copy), write it with its children, and mark
//                its events processed. Two copies of an event, or events in the wrong order, end in the same rows:
//                the last fetch wins. A deleted customer is marked deleted; a deleted (draft) invoice is removed; a
//                deleted price, product or coupon is kept, since past invoices still name it. When an event for the
//                object arrived while the fetch ran, the object is queued again.
//   recordEvents Store events once each (the same event twice is stored once) and queue a sync for each new one.
//   pollEvents   Every 5 minutes: read /v1/events newer than the last event id (a page at a time, saving the newest
//                id after each page). With no last id, or one Stripe no longer has (events are kept 30 days), from
//                the last event's time, or from when the source was connected. Key sources have no webhook, so this
//                is how they stay current; for app sources it catches any webhook Stripe couldn't deliver.
//   check        Nightly: fetch every subscription Stripe still has open, and any ours still open that Stripe
//                doesn't list as open, and write them.
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  PAGE_LIMIT,
  StripeError,
  type StripeList,
  type StripeObject,
} from '../lib/client';
import { mysqlTime } from '../lib/rows';
import { PulseStripeEvent, PulseStripeEvents } from '../PulseStripe.constants';
import { eventRow, isSyncType, parseEvent } from '../lib/webhook';
import { PulseStripeSource } from '../models/PulseStripeSource.model';
import { stopJob } from './errors';
import { PulseStripeQueueService } from './PulseStripeQueue.service';
import { PulseStripeSourceService } from './PulseStripeSource.service';
import { PulseStripeStoreService, StoreCtx } from './PulseStripeStore.service';

type Obj = Record<string, unknown>;

/** Object types whose changes move money in the Stripe balance (B2 books them). */
const BOOKED_TYPES = new Set<string>(['charge', 'refund', 'dispute', 'payout']);
const str = (v: unknown): string | null =>
  typeof v === 'string' && v !== '' ? v : null;
const DAY_S = 86_400;
const EVENTS_KEPT_S = 30 * DAY_S;
const missing = (e: unknown) => e instanceof StripeError && e.missing;
const iso = (v: Date | string | null | undefined) =>
  v ? new Date(v).toISOString() : null;

@Injectable()
export class PulseStripeSyncService {
  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly store: PulseStripeStoreService,
    private readonly queue: PulseStripeQueueService,
    private readonly events: EventEmitter2,
  ) {}

  public async syncObject(
    organizationId: string,
    sourceId: unknown,
    type: unknown,
    objectId: unknown,
  ): Promise<{ written: boolean } | null> {
    const id = str(objectId);
    if (!isSyncType(type) || !id || id.length > 64)
      throw stopJob(`sync: bad object ${JSON.stringify({ type, objectId })}`);
    const source = await this.sources.load(sourceId);
    if (!source || source.status === 'error') return null;
    const startedAt = new Date(this.sources.now()).toISOString();
    const stripe = this.sources.client(source);
    const ctx: StoreCtx = { sourceId: source.id, stripe };
    const knex = this.sources.knex();
    const path = (p: string) => `${p}/${encodeURIComponent(id)}`;
    const at = startedAt;
    let written = true;
    try {
      switch (type) {
        case 'customer': {
          let c: Obj;
          try {
            c = await stripe.get(path('/v1/customers'));
          } catch (e) {
            if (!missing(e)) throw e;
            c = { id, object: 'customer', deleted: true };
          }
          if (c.deleted === true) {
            await knex.raw(
              `INSERT INTO PULSE_STRIPE_CUSTOMERS (source_id, id, deleted, raw, updated_at) VALUES (?, ?, 1, ?, ?)
               ON DUPLICATE KEY UPDATE deleted = IF(updated_at <= VALUES(updated_at), 1, deleted), updated_at = GREATEST(updated_at, VALUES(updated_at))`,
              [source.id, id, JSON.stringify(c), mysqlTime(at)],
            );
          } else await this.store.customers(ctx, [c], at);
          break;
        }
        case 'subscription':
          await this.store.subscriptions(
            ctx,
            [
              await stripe.get(path('/v1/subscriptions'), {
                expand: ['discounts'],
              }),
            ],
            at,
          );
          break;
        case 'invoice':
          try {
            await this.store.invoices(
              ctx,
              [
                await stripe.get(path('/v1/invoices'), {
                  expand: ['discounts'],
                }),
              ],
              at,
            );
          } catch (e) {
            if (!missing(e)) throw e;
            // A draft that was deleted: gone from Stripe, so gone here, with its lines.
            await knex('pulse_stripe_invoice_lines')
              .where({ source_id: source.id, invoice_id: id })
              .delete();
            await knex('pulse_stripe_invoices')
              .where({ source_id: source.id, id })
              .delete();
          }
          break;
        case 'charge': {
          const ch = await stripe.get(path('/v1/charges'), {
            expand: ['balance_transaction'],
          });
          const bt = ch.balance_transaction;
          if (bt && typeof bt === 'object')
            await this.store.balanceTransactions(ctx, [bt as Obj], at);
          await this.store.charges(
            ctx,
            [{ ...ch, balance_transaction: str((bt as Obj)?.id) ?? bt }],
            at,
          );
          const customer = typeof ch.customer === 'string' ? ch.customer : null;
          await this.store.refunds(
            ctx,
            await stripe.listAll('/v1/refunds', { charge: id }),
            at,
            customer,
          );
          break;
        }
        case 'refund': {
          // B2: the refund's balance transaction is booked, so it comes along.
          const r = await stripe.get(path('/v1/refunds'), {
            expand: ['charge', 'balance_transaction'],
          });
          await this.storeExpandedBts(ctx, r, ['balance_transaction'], at);
          await this.store.refunds(ctx, [r], at);
          break;
        }
        case 'dispute':
          await this.store.disputes(
            ctx,
            [await stripe.get(path('/v1/disputes'))],
            at,
          );
          break;
        case 'payout': {
          // B2: the payout's own balance transaction (and a failed payout's return) are booked.
          const p = await stripe.get(path('/v1/payouts'), {
            expand: ['balance_transaction', 'failure_balance_transaction'],
          });
          await this.storeExpandedBts(
            ctx,
            p,
            ['balance_transaction', 'failure_balance_transaction'],
            at,
          );
          await this.store.payouts(ctx, [p], at);
          break;
        }
        case 'price':
        case 'product':
        case 'coupon': {
          // Kept when deleted: past invoices and discounts still name them.
          try {
            const o = await stripe.get(path(`/v1/${type}s`));
            await this.store[`${type}s` as 'prices' | 'products' | 'coupons'](
              ctx,
              [o],
              at,
            );
          } catch (e) {
            if (!missing(e)) throw e;
          }
          break;
        }
      }
    } catch (e) {
      if (missing(e)) written = false;
      else await this.sources.failure(source, e, `sync ${type}`);
    }
    await knex.raw(
      'UPDATE PULSE_STRIPE_EVENTS SET processed_at = ? WHERE source_id = ? AND sync_id = ? AND processed_at IS NULL AND received_at <= ?',
      [
        mysqlTime(new Date(this.sources.now()).toISOString()),
        source.id,
        id,
        mysqlTime(startedAt),
      ],
    );
    // An event that arrived while this ran: its job id was taken by this job, so queue the object again.
    const [later] = await knex.raw(
      'SELECT 1 FROM PULSE_STRIPE_EVENTS WHERE source_id = ? AND sync_id = ? AND processed_at IS NULL AND received_at > ? LIMIT 1',
      [source.id, id, mysqlTime(startedAt)],
    );
    if (later.length)
      await this.queue.syncObject(organizationId, source.id, type, id, true);
    // B2: money moved, so book it (the job waits a little to gather a burst).
    if (written && BOOKED_TYPES.has(type) && source.books?.enabled)
      await this.queue.book(organizationId);
    await this.events.emitAsync(PulseStripeEvents.Synced, {
      organizationId,
      sourceId: source.id,
      objectType: type,
      objectId: id,
    } satisfies PulseStripeEvent);
    return { written };
  }

  /** Store the balance transactions expanded on an object, and put their ids back in their place. */
  private async storeExpandedBts(
    ctx: StoreCtx,
    o: Obj,
    fields: string[],
    at: string,
  ) {
    const bts: Obj[] = [];
    for (const f of fields) {
      const v = o[f];
      if (v && typeof v === 'object') {
        bts.push(v as Obj);
        o[f] = str((v as Obj).id);
      }
    }
    if (bts.length) await this.store.balanceTransactions(ctx, bts, at);
  }

  /** Store events once each, oldest first, and queue a sync for each new one. Returns how many were new. */
  public async recordEvents(
    organizationId: string,
    source: Pick<PulseStripeSource, 'id'>,
    events: Obj[],
  ): Promise<number> {
    const rows = events
      .map(parseEvent)
      .filter((e): e is NonNullable<typeof e> => !!e)
      .map(eventRow)
      .sort((a, b) =>
        a.created < b.created
          ? -1
          : a.created > b.created
            ? 1
            : a.id < b.id
              ? -1
              : 1,
      );
    const knex = this.sources.knex();
    const receivedAt = mysqlTime(new Date(this.sources.now()).toISOString());
    let fresh = 0;
    for (const r of rows) {
      const [res] = await knex.raw(
        `INSERT IGNORE INTO PULSE_STRIPE_EVENTS (source_id, id, type, created, object_id, customer_id, changed, sync_type, sync_id, received_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          source.id,
          r.id,
          r.type,
          mysqlTime(r.created),
          r.object_id,
          r.customer_id,
          r.changed ? JSON.stringify(r.changed) : null,
          r.sync_type,
          r.sync_id,
          receivedAt,
        ],
      );
      if (!res.affectedRows) continue;
      fresh++;
      if (r.sync_type && r.sync_id)
        await this.queue.syncObject(
          organizationId,
          source.id,
          r.sync_type,
          r.sync_id,
        );
    }
    return fresh;
  }

  private async saveWatermark(sourceId: number, e: Obj) {
    await this.sources
      .knex()
      .raw(
        'UPDATE PULSE_STRIPE_SOURCES SET last_event_id = ?, last_event_at = ? WHERE id = ?',
        [
          str(e.id),
          mysqlTime(new Date((Number(e.created) || 0) * 1000).toISOString()),
          sourceId,
        ],
      );
  }

  public async pollEvents(
    organizationId: string,
  ): Promise<{ seen: number; stored: number } | null> {
    const source = await this.sources.current();
    if (!source || source.status === 'error') return null;
    const nowS = Math.floor(this.sources.now() / 1000);
    const stripe = this.sources.client(source);
    let seen = 0;
    let stored = 0;
    try {
      let after = source.lastEventId;
      if (after) {
        try {
          for (;;) {
            const page = await stripe.get<StripeList<StripeObject>>(
              '/v1/events',
              { limit: PAGE_LIMIT, ending_before: after },
            );
            if (!page.data.length) break;
            seen += page.data.length;
            stored += await this.recordEvents(
              organizationId,
              source,
              page.data,
            );
            await this.saveWatermark(source.id, page.data[0]!);
            after = page.data[0]!.id!;
            if (!page.has_more) break;
          }
        } catch (e) {
          if (!missing(e)) throw e;
          after = null; // older than Stripe keeps: read by time instead
        }
      }
      if (!after) {
        const from =
          Date.parse(
            iso(source.lastEventAt) ??
              iso(source.createdAt) ??
              new Date(this.sources.now()).toISOString(),
          ) / 1000;
        const since = Math.max(Math.floor(from) - 120, nowS - EVENTS_KEPT_S);
        const events = await stripe.listAll(
          '/v1/events',
          { created: { gte: since } },
          50_000,
        );
        seen += events.length;
        stored += await this.recordEvents(organizationId, source, events);
        if (events[0]) await this.saveWatermark(source.id, events[0]);
      }
    } catch (e) {
      await this.sources.failure(source, e, 'poll events');
    }
    await this.sources
      .knex()
      .raw('UPDATE PULSE_STRIPE_SOURCES SET last_synced_at = ? WHERE id = ?', [
        mysqlTime(new Date(this.sources.now()).toISOString()),
        source.id,
      ]);
    return { seen, stored };
  }

  public currentSource() {
    return this.sources.current();
  }

  public async check(): Promise<{ open: number; refetched: number } | null> {
    const source = await this.sources.current();
    if (!source || source.status !== 'live') return null;
    const at = new Date(this.sources.now()).toISOString();
    const stripe = this.sources.client(source);
    const ctx: StoreCtx = { sourceId: source.id, stripe };
    let refetched = 0;
    let open: StripeObject[] = [];
    try {
      open = await stripe.listAll(
        '/v1/subscriptions',
        { expand: ['data.discounts'] },
        200_000,
      );
      await this.store.subscriptions(ctx, open, at);
      const openIds = open
        .map((s) => str(s.id))
        .filter((x): x is string => !!x);
      const stale = await this.sources
        .knex()('pulse_stripe_subscriptions')
        .where('source_id', source.id)
        .whereNotIn('status', ['canceled', 'incomplete_expired'])
        .modify((q) => (openIds.length ? q.whereNotIn('id', openIds) : q))
        .select('id');
      for (const s of stale) {
        try {
          await this.store.subscriptions(
            ctx,
            [
              await stripe.get(
                `/v1/subscriptions/${encodeURIComponent(s.id)}`,
                { expand: ['discounts'] },
              ),
            ],
            at,
          );
          refetched++;
        } catch (e) {
          if (!missing(e)) throw e;
        }
      }
    } catch (e) {
      await this.sources.failure(source, e, 'check');
    }
    return { open: open.length, refetched };
  }
}
