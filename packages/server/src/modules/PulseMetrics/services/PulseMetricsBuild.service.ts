// PulseARR B3: build the MRR history from the stored Stripe rows (PulseStripe), with the MRR engine (lib/mrr).
//
// Each customer is built whole from its subscriptions, invoices (and their lines), charges, refunds and subscription
// events, plus every price and coupon. The result replaces that customer's movements and MRR days in one
// transaction, so building again gives the same rows. Then the company's daily totals are rebuilt from all
// movements. A customer that can't be built yet (a price or a currency rate not loaded) keeps its last rows and
// records why; the next build tries again.
import { Injectable, Logger } from '@nestjs/common';
import { Knex } from 'knex';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import { PulseStripeSource } from '@/modules/PulseStripe/models/PulseStripeSource.model';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import { dailyTotals, MovementIn } from '../lib/metrics';
import { dayText, dayOf } from '../lib/mrr/days';
import { buildCustomer } from '../lib/mrr/engine';
import { fromStripe, StripeData } from '../lib/mrr/stripe';
import { BuildResult, FxRate } from '../lib/mrr/types';
import { PulseFxService } from './PulseFx.service';

type Obj = Record<string, unknown>;

/** Customers built per batch (one load and one transaction). */
const BATCH = 200;

const SUBSCRIPTION_EVENTS = [
  'customer.subscription.updated',
  'customer.subscription.paused',
  'customer.subscription.resumed',
  'customer.subscription.pending_update_applied',
];

const json = (v: unknown): Obj | null => {
  if (v == null) return null;
  if (typeof v === 'object') return v as Obj;
  try {
    const o = JSON.parse(String(v));
    return o && typeof o === 'object' ? (o as Obj) : null;
  } catch {
    return null;
  }
};

const inList = (xs: unknown[]) => xs.map(() => '?').join(', ');

/** MySQL datetime text for a unix time (UTC). */
const mysqlAt = (t: number) =>
  new Date(t * 1000).toISOString().slice(0, 19).replace('T', ' ');

export type BuildSummary = {
  customers: number;
  built: number;
  failed: number;
  days: number;
};

@Injectable()
export class PulseMetricsBuildService {
  private readonly logger = new Logger(PulseMetricsBuildService.name);
  /** Tests fix "today". */
  public today: () => string = () => dayText(dayOf(Date.now() / 1000));

  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly tenancy: TenancyContext,
    private readonly fx: PulseFxService,
  ) {}

  private knex(): Knex {
    return this.sources.knex();
  }

  private async currency(): Promise<string> {
    const m = await this.tenancy.getTenantMetadata();
    return String(m?.baseCurrency || 'USD').toLowerCase();
  }

  /** Every customer with billing history. */
  private async customerIds(sourceId: number): Promise<string[]> {
    const [rows] = await this.knex().raw(
      `SELECT customer_id FROM PULSE_STRIPE_SUBSCRIPTIONS WHERE source_id = ? AND customer_id IS NOT NULL
       UNION SELECT customer_id FROM PULSE_STRIPE_INVOICES WHERE source_id = ? AND customer_id IS NOT NULL
       UNION SELECT customer_id FROM PULSE_MRR_CUSTOMERS WHERE source_id = ?`,
      [sourceId, sourceId, sourceId],
    );
    return (rows as { customer_id: string }[]).map((r) => r.customer_id).sort();
  }

  /** The Stripe rows of a batch of customers, as the engine's mapper takes them. */
  private async load(
    sourceId: number,
    ids: string[],
    shared: { prices: Obj[]; coupons: Obj[] },
  ) {
    const k = this.knex();
    const raw = async (sql: string, args: unknown[]) =>
      ((await k.raw(sql, args))[0] as Obj[]) ?? [];
    const by = <T>(rows: Obj[], key: string, map: (r: Obj) => T | null) => {
      const out = new Map<string, T[]>();
      for (const r of rows) {
        const v = map(r);
        const c = String(r[key] ?? '');
        if (v && c) out.set(c, [...(out.get(c) ?? []), v]);
      }
      return out;
    };
    const customers = by(
      await raw(
        `SELECT id, raw FROM PULSE_STRIPE_CUSTOMERS WHERE source_id = ? AND id IN (${inList(ids)})`,
        [sourceId, ...ids],
      ),
      'id',
      (r) => json(r.raw),
    );
    const subRows = await raw(
      `SELECT id, customer_id, raw FROM PULSE_STRIPE_SUBSCRIPTIONS WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const subs = by(subRows, 'customer_id', (r) => json(r.raw));
    const subIds = subRows.map((r) => String(r.id));
    const items = subIds.length
      ? by(
          await raw(
            `SELECT subscription_id, raw FROM PULSE_STRIPE_SUBSCRIPTION_ITEMS WHERE source_id = ? AND subscription_id IN (${inList(subIds)})`,
            [sourceId, ...subIds],
          ),
          'subscription_id',
          (r) => json(r.raw),
        )
      : new Map<string, Obj[]>();
    const invoices = by(
      await raw(
        `SELECT customer_id, raw FROM PULSE_STRIPE_INVOICES WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
        [sourceId, ...ids],
      ),
      'customer_id',
      (r) => json(r.raw),
    );
    const lineRows = await raw(
      `SELECT invoice_id, customer_id, raw FROM PULSE_STRIPE_INVOICE_LINES WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const lines = by(lineRows, 'customer_id', (r) => {
      const line = json(r.raw);
      return line ? { invoiceId: String(r.invoice_id), line } : null;
    });
    const charges = by(
      await raw(
        `SELECT customer_id, raw FROM PULSE_STRIPE_CHARGES WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
        [sourceId, ...ids],
      ),
      'customer_id',
      (r) => json(r.raw),
    );
    const refunds = by(
      await raw(
        `SELECT customer_id, raw FROM PULSE_STRIPE_REFUNDS WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
        [sourceId, ...ids],
      ),
      'customer_id',
      (r) => json(r.raw),
    );
    // Subscription events: when each subscription last changed (only the fields that changed are stored).
    const events = by(
      await raw(
        `SELECT id, type, DATE_FORMAT(created, '%Y-%m-%dT%H:%i:%sZ') AS created_at, object_id, customer_id, changed
           FROM PULSE_STRIPE_EVENTS WHERE source_id = ? AND customer_id IN (${inList(ids)}) AND type IN (${inList(SUBSCRIPTION_EVENTS)})`,
        [sourceId, ...ids, ...SUBSCRIPTION_EVENTS],
      ),
      'customer_id',
      (r) => {
        const changed =
          typeof r.changed === 'string'
            ? (JSON.parse(r.changed) as unknown)
            : r.changed;
        return {
          id: r.id,
          type: r.type,
          created: Math.floor(Date.parse(String(r.created_at)) / 1000),
          data: {
            object: { id: r.object_id },
            ...(Array.isArray(changed)
              ? {
                  previous_attributes: Object.fromEntries(
                    changed.map((f) => [String(f), true]),
                  ),
                }
              : {}),
          },
        } as Obj;
      },
    );
    return ids.map((id) => {
      const mySubs = subs.get(id) ?? [];
      const data: StripeData = {
        customer: customers.get(id)?.[0] ?? null,
        subscriptions: mySubs,
        subscriptionItems: mySubs.flatMap((s) => items.get(String(s.id)) ?? []),
        invoices: invoices.get(id) ?? [],
        invoiceLines: lines.get(id) ?? [],
        prices: shared.prices,
        coupons: shared.coupons,
        charges: charges.get(id) ?? [],
        refunds: refunds.get(id) ?? [],
        events: events.get(id) ?? [],
      };
      return { id, data };
    });
  }

  private async shared(sourceId: number) {
    const [prices] = await this.knex().raw(
      'SELECT raw FROM PULSE_STRIPE_PRICES WHERE source_id = ?',
      [sourceId],
    );
    const [coupons] = await this.knex().raw(
      'SELECT raw FROM PULSE_STRIPE_COUPONS WHERE source_id = ?',
      [sourceId],
    );
    const map = (rows: { raw: unknown }[]) =>
      rows.map((r) => json(r.raw)).filter((x): x is Obj => !!x);
    return { prices: map(prices), coupons: map(coupons) };
  }

  /** The currencies the batch bills in, for the rates. */
  private currenciesOf(datas: StripeData[]): string[] {
    const out = new Set<string>();
    for (const d of datas)
      for (const s of d.subscriptions ?? [])
        if (typeof s.currency === 'string') out.add(s.currency.toLowerCase());
    return [...out];
  }

  /** Replace a batch's rows: built customers get their new movements and days; failed ones keep theirs. */
  private async write(
    sourceId: number,
    built: BuildResult[],
    failed: { id: string; error: string }[],
  ) {
    const now = mysqlAt(Date.now() / 1000);
    await this.knex().transaction(async (trx) => {
      const ids = built.map((b) => b.customerId);
      if (ids.length) {
        await trx.raw(
          `DELETE FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
          [sourceId, ...ids],
        );
        await trx.raw(
          `DELETE FROM PULSE_MRR_CUSTOMER_DAYS WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
          [sourceId, ...ids],
        );
      }
      const movements = built.flatMap((b) =>
        b.movements.map((m) => [
          sourceId,
          b.customerId,
          m.subscriptionId,
          m.day,
          mysqlAt(m.at),
          m.kind,
          m.amount,
          m.mrrBefore,
          m.mrrAfter,
          m.currency,
          m.originalAmount,
          m.originalCurrency,
          m.rate,
          m.cause.type,
          m.cause.id.slice(0, 64),
        ]),
      );
      for (let i = 0; i < movements.length; i += 500) {
        const chunk = movements.slice(i, i + 500);
        await trx.raw(
          `INSERT INTO PULSE_MRR_MOVEMENTS (source_id, customer_id, subscription_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)
           VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}`,
          chunk.flat(),
        );
      }
      const days = built.flatMap((b) =>
        b.days.map((d) => [
          sourceId,
          b.customerId,
          d.from,
          d.to,
          d.mrr,
          d.mrrNative,
          d.nativeCurrency,
          d.rate,
        ]),
      );
      for (let i = 0; i < days.length; i += 500) {
        const chunk = days.slice(i, i + 500);
        await trx.raw(
          `INSERT INTO PULSE_MRR_CUSTOMER_DAYS (source_id, customer_id, from_day, to_day, mrr, mrr_native, native_currency, rate)
           VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}`,
          chunk.flat(),
        );
      }
      for (const b of built) {
        const last = b.days[b.days.length - 1];
        await trx.raw(
          `INSERT INTO PULSE_MRR_CUSTOMERS (source_id, customer_id, mrr, native_currency, mrr_native, first_day, last_change, error, built_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
           ON DUPLICATE KEY UPDATE mrr = VALUES(mrr), native_currency = VALUES(native_currency), mrr_native = VALUES(mrr_native),
             first_day = VALUES(first_day), last_change = VALUES(last_change), error = NULL, built_at = VALUES(built_at)`,
          [
            sourceId,
            b.customerId,
            b.mrr,
            last?.nativeCurrency ?? null,
            last?.mrrNative ?? 0,
            b.movements[0]?.day ?? null,
            b.movements[b.movements.length - 1]?.day ?? null,
            now,
          ],
        );
      }
      for (const f of failed)
        await trx.raw(
          `INSERT INTO PULSE_MRR_CUSTOMERS (source_id, customer_id, error, built_at) VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE error = VALUES(error), built_at = VALUES(built_at)`,
          [sourceId, f.id, f.error.slice(0, 2000), now],
        );
    });
  }

  /** Build these customers (every customer when `ids` is null), then the daily totals. */
  public async build(
    ids: string[] | null = null,
  ): Promise<BuildSummary | null> {
    const source = await this.sources.current();
    if (!source) return null;
    const currency = await this.currency();
    const asOf = this.today();
    const all = ids ?? (await this.customerIds(source.id));
    const shared = await this.shared(source.id);
    let built = 0;
    let failed = 0;
    for (let i = 0; i < all.length; i += BATCH) {
      const batch = await this.load(source.id, all.slice(i, i + BATCH), shared);
      const currencies = this.currenciesOf(batch.map((b) => b.data)).filter(
        (c) => c !== currency,
      );
      const fx: FxRate[] = currencies.length
        ? await this.fx.rates([...currencies, currency])
        : [];
      const ok: BuildResult[] = [];
      const bad: { id: string; error: string }[] = [];
      for (const { id, data } of batch) {
        try {
          ok.push(
            buildCustomer(
              fromStripe(data, { currency, asOf, fx, customerId: id }),
            ),
          );
        } catch (e) {
          bad.push({ id, error: (e as Error).message });
        }
      }
      await this.write(source.id, ok, bad);
      built += ok.length;
      failed += bad.length;
      if (bad.length)
        this.logger.warn(
          `MRR: ${bad.length} customer(s) not built. First: ${bad[0].id}: ${bad[0].error}`,
        );
    }
    const days = await this.daily(source);
    return { customers: all.length, built, failed, days };
  }

  /** Rebuild the company's daily totals from every movement. Returns how many days were written. */
  public async daily(source?: PulseStripeSource | null): Promise<number> {
    const src = source ?? (await this.sources.current());
    if (!src) return 0;
    const [rows] = await this.knex().raw(
      "SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, kind, amount FROM PULSE_MRR_MOVEMENTS WHERE source_id = ?",
      [src.id],
    );
    const movements: MovementIn[] = (rows as any[]).map((r) => ({
      day: r.day,
      kind: r.kind,
      amount: Number(r.amount),
    }));
    const totals = dailyTotals(movements, this.today());
    const now = mysqlAt(Date.now() / 1000);
    await this.knex().transaction(async (trx) => {
      await trx.raw('DELETE FROM PULSE_MRR_DAILY WHERE source_id = ?', [
        src.id,
      ]);
      for (let i = 0; i < totals.length; i += 500) {
        const chunk = totals.slice(i, i + 500);
        await trx.raw(
          `INSERT INTO PULSE_MRR_DAILY (source_id, day, mrr, new_mrr, expansion_mrr, reactivation_mrr, contraction_mrr, churned_mrr, active_customers, new_customers, reactivated_customers, churned_customers)
           VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}`,
          chunk.flatMap((d) => [
            src.id,
            d.day,
            d.mrr,
            d.newMrr,
            d.expansionMrr,
            d.reactivationMrr,
            d.contractionMrr,
            d.churnedMrr,
            d.activeCustomers,
            d.newCustomers,
            d.reactivatedCustomers,
            d.churnedCustomers,
          ]),
        );
      }
      const [errs] = await trx.raw(
        'SELECT COUNT(*) AS n FROM PULSE_MRR_CUSTOMERS WHERE source_id = ? AND error IS NOT NULL',
        [src.id],
      );
      const n = Number((errs as any[])[0]?.n ?? 0);
      await trx.raw(
        'UPDATE PULSE_STRIPE_SOURCES SET metrics_built_at = ?, metrics_error = ? WHERE id = ?',
        [
          now,
          n
            ? `${n} customer(s) could not be counted yet. They are tried again on the next build.`
            : null,
          src.id,
        ],
      );
    });
    return totals.length;
  }

  /** Delete every metrics row of a source (Stripe was disconnected). */
  public async remove(sourceId: number) {
    for (const t of [
      'PULSE_MRR_MOVEMENTS',
      'PULSE_MRR_CUSTOMER_DAYS',
      'PULSE_MRR_CUSTOMERS',
      'PULSE_MRR_DAILY',
    ])
      await this.knex().raw(`DELETE FROM ${t} WHERE source_id = ?`, [sourceId]);
  }

  /** The customer a Stripe object belongs to, from the stored rows. */
  public async customerOf(type: string, id: string): Promise<string | null> {
    if (type === 'customer') return id;
    const table = {
      subscription: 'PULSE_STRIPE_SUBSCRIPTIONS',
      invoice: 'PULSE_STRIPE_INVOICES',
      charge: 'PULSE_STRIPE_CHARGES',
      refund: 'PULSE_STRIPE_REFUNDS',
    }[type];
    if (!table) return null;
    const source = await this.sources.current();
    if (!source) return null;
    const [rows] = await this.knex().raw(
      `SELECT customer_id FROM ${table} WHERE source_id = ? AND id = ? LIMIT 1`,
      [source.id, id],
    );
    return (rows as any[])[0]?.customer_id ?? null;
  }
}
