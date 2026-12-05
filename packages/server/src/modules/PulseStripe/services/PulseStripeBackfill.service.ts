// PulseARR: loading a source's history, one job per object type. Ported from the old PulseARR app
// (worker/stripe/backfill.ts).
//
// Each page of 100 is written (upserts, so a page written twice leaves one row each), then its last id is saved as
// the cursor in the source's backfill[object]. A job that stalls, or a worker that stops, picks up after the last
// saved page. Invoices load the last 12 months first; when they're done, `invoices_older` loads the rest. When every
// type is done, the source goes live.
//
// Test mode: Stripe leaves customers, subscriptions and invoices on test clocks out of its lists. Customers and
// subscriptions can be listed by test_clock; invoices can't (Stripe refuses the parameter), so they are listed by
// each customer on a clock. In a test-mode source, once the plain list is done, the job works out those parts once
// (backfill[object].parts) and goes through them one at a time (.part), each with its own cursor. A key that can't
// read test clocks (403) just skips them.
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  StripeError,
  PAGE_LIMIT,
  type StripeList,
  type StripeObject,
  type StripeClient,
} from '../lib/client';
import { BACKFILL_OBJECTS, OLDER_INVOICES, type BackfillObject } from '../lib';
import {
  BackfillState,
  PulseStripeSource,
} from '../models/PulseStripeSource.model';
import { PulseStripeEvent, PulseStripeEvents } from '../PulseStripe.constants';
import { stopJob } from './errors';
import { PulseStripeQueueService } from './PulseStripeQueue.service';
import { PulseStripeSourceService } from './PulseStripeSource.service';
import { PulseStripeStoreService, StoreCtx } from './PulseStripeStore.service';

type Obj = Record<string, unknown>;
const YEAR_S = 365 * 86_400;

type Spec = {
  path: string;
  params: (s: BackfillState) => Record<string, unknown>;
  store: (c: StoreCtx, objs: Obj[], at: string) => Promise<number>;
};

/** The types Stripe hides on test clocks, and the list parameter that reaches them. */
const CLOCK_PARAM: Partial<Record<string, 'test_clock' | 'customer'>> = {
  customers: 'test_clock',
  subscriptions: 'test_clock',
  invoices: 'customer',
  [OLDER_INVOICES]: 'customer',
};

const done = (b: Record<string, BackfillState> | null | undefined, o: string) =>
  b?.[o]?.done === true;

@Injectable()
export class PulseStripeBackfillService {
  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly store: PulseStripeStoreService,
    private readonly queue: PulseStripeQueueService,
    private readonly events: EventEmitter2,
  ) {}

  private specs(): Record<BackfillObject, Spec> {
    const s = this.store;
    return {
      products: { path: '/v1/products', params: () => ({}), store: s.products },
      prices: { path: '/v1/prices', params: () => ({}), store: s.prices },
      coupons: { path: '/v1/coupons', params: () => ({}), store: s.coupons },
      customers: {
        path: '/v1/customers',
        params: () => ({}),
        store: s.customers,
      },
      subscriptions: {
        path: '/v1/subscriptions',
        params: () => ({ status: 'all', expand: ['data.discounts'] }),
        store: s.subscriptions,
      },
      invoices: {
        path: '/v1/invoices',
        params: (st) => ({
          created: { gte: st.boundary },
          expand: ['data.discounts'],
        }),
        store: s.invoices,
      },
      [OLDER_INVOICES]: {
        path: '/v1/invoices',
        params: (st) => ({
          created: { lt: st.boundary },
          expand: ['data.discounts'],
        }),
        store: s.invoices,
      },
      charges: { path: '/v1/charges', params: () => ({}), store: s.charges },
      refunds: {
        path: '/v1/refunds',
        params: () => ({ expand: ['data.charge'] }),
        store: (c, objs, at) => s.refunds(c, objs, at),
      },
      disputes: { path: '/v1/disputes', params: () => ({}), store: s.disputes },
      payouts: { path: '/v1/payouts', params: () => ({}), store: s.payouts },
      balance_transactions: {
        path: '/v1/balance_transactions',
        params: () => ({}),
        store: (c, objs, at) => s.balanceTransactions(c, objs, at),
      },
    };
  }

  private async testClocks(stripe: StripeClient): Promise<string[]> {
    try {
      const clocks = await stripe.listAll(
        '/v1/test_helpers/test_clocks',
        {},
        10_000,
      );
      return clocks
        .map((c) => c.id)
        .filter((id): id is string => typeof id === 'string')
        .sort();
    } catch (e) {
      if (e instanceof StripeError && (e.status === 403 || e.status === 404))
        return [];
      throw e;
    }
  }

  /** The clocks, or for invoices every customer on a clock, sorted. */
  private async testClockParts(
    stripe: StripeClient,
    by: 'test_clock' | 'customer',
  ): Promise<string[]> {
    const clocks = await this.testClocks(stripe);
    if (by === 'test_clock') return clocks;
    const ids = new Set<string>();
    for (const clock of clocks) {
      try {
        for (const c of await stripe.listAll(
          '/v1/customers',
          { test_clock: clock },
          100_000,
        ))
          if (typeof c.id === 'string') ids.add(c.id);
      } catch (e) {
        if (!(e instanceof StripeError && e.missing)) throw e;
      }
    }
    return [...ids].sort();
  }

  public async run(
    organizationId: string,
    sourceId: unknown,
    object: unknown,
  ): Promise<{ pages: number; rows: number } | null> {
    const specs = this.specs();
    if (
      typeof object !== 'string' ||
      !Object.prototype.hasOwnProperty.call(specs, object)
    )
      throw stopJob(`backfill: unknown object ${JSON.stringify(object)}`);
    const source: PulseStripeSource | null = await this.sources.load(sourceId);
    if (!source || source.status === 'error') return null;
    const spec = specs[object as BackfillObject];
    let state: BackfillState = { ...(source.backfill?.[object] ?? {}) };
    let pages = 0;
    let rows = 0;

    if (!state.done) {
      // The line between recent and older invoices is set once and kept, so both halves agree after a restart.
      if (object === 'invoices' && typeof state.boundary !== 'number')
        state.boundary = Math.floor(this.sources.now() / 1000) - YEAR_S;
      if (object === OLDER_INVOICES && typeof state.boundary !== 'number') {
        const b = source.backfill?.invoices?.boundary;
        if (typeof b !== 'number')
          throw new Error('backfill: older invoices before the recent ones');
        state.boundary = b;
      }
      const stripe = this.sources.client(source);
      const ctx: StoreCtx = { sourceId: source.id, stripe };
      const by = CLOCK_PARAM[object];
      try {
        for (;;) {
          const fetchedAt = new Date(this.sources.now()).toISOString();
          const part = by && state.part ? { [by]: state.part } : {};
          let page: StripeList<StripeObject>;
          try {
            page = await stripe.get<StripeList<StripeObject>>(spec.path, {
              limit: PAGE_LIMIT,
              ...spec.params(state),
              ...part,
              starting_after: state.cursor ?? undefined,
            });
          } catch (e) {
            // A test clock or customer deleted after it was listed: nothing left on it.
            if (!(state.part && e instanceof StripeError && e.missing)) throw e;
            page = { object: 'list', data: [], has_more: false };
          }
          rows += await spec.store(ctx, page.data, fetchedAt);
          pages++;
          const last = page.data.at(-1)?.id;
          state = {
            ...state,
            cursor: last ?? state.cursor ?? null,
            count: (state.count ?? 0) + page.data.length,
            done: !page.has_more || !last,
          };
          if (state.done && !source.livemode && by) {
            const parts =
              state.parts ?? (await this.testClockParts(stripe, by));
            const next = parts[state.part ? parts.indexOf(state.part) + 1 : 0];
            state = next
              ? { ...state, parts, part: next, cursor: null, done: false }
              : { ...state, parts };
          }
          if (state.done)
            state.finished_at = new Date(this.sources.now()).toISOString();
          await this.sources.saveState(source.id, object, state);
          if (state.done) break;
        }
      } catch (e) {
        await this.sources.failure(source, e, `backfill ${object}`);
      }
    }

    // Also runs when a restarted job finds its type already done, so nothing that follows is ever skipped.
    if (object === 'invoices')
      await this.queue.backfill(organizationId, source.id, OLDER_INVOICES);
    const now = (await this.sources.load(source.id))?.backfill;
    if ([...BACKFILL_OBJECTS, OLDER_INVOICES].every((o) => done(now, o))) {
      await this.sources
        .knex()
        .raw(
          "UPDATE PULSE_STRIPE_SOURCES SET status = 'live', last_error = NULL WHERE id = ? AND status = 'importing'",
          [source.id],
        );
      // B2: the history is in, so book it. B3: and build the metrics.
      await this.queue.book(organizationId);
      await this.events.emitAsync(PulseStripeEvents.Imported, {
        organizationId,
        sourceId: source.id,
      } satisfies PulseStripeEvent);
    }
    return { pages, rows };
  }
}
