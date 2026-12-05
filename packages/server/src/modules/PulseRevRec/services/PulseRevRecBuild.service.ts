// PulseARR B4: build the revenue schedules from the stored Stripe rows (PulseStripe), with lib/schedule.ts.
//
// Each customer is built whole from its invoices (and their lines), refunds and subscriptions. The result replaces
// that customer's rows in one transaction, so building again gives the same rows.
import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import { mysqlTime } from '@/modules/PulseStripe/lib/rows';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import { schedule } from '../lib/schedule';
import {
  RevInvoiceRow,
  RevLineRow,
  RevRefundRow,
  RevSubscriptionRow,
  toRevInput,
} from '../lib/stripe';

type Obj = Record<string, unknown>;

/** Customers built per batch (one load and one transaction). */
const BATCH = 200;

const TABLES = [
  'PULSE_REV_REC_LINES',
  'PULSE_REV_REC_MONTHS',
  'PULSE_REV_REC_REFUNDS',
  'PULSE_REV_REC_CREDITS',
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
const TIME = "'%Y-%m-%d %H:%i:%s'";

export type RevRecBuildSummary = {
  customers: number;
  lines: number;
};

@Injectable()
export class PulseRevRecBuildService {
  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly tenancy: TenancyContext,
  ) {}

  private knex(): Knex {
    return this.sources.knex();
  }

  public async meta() {
    const m = await this.tenancy.getTenantMetadata();
    return {
      currency: String(m?.baseCurrency || 'USD').toLowerCase(),
      timeZone: m?.timezone || 'UTC',
    };
  }

  /** Every customer with invoices, or with schedules from before. */
  private async customerIds(sourceId: number): Promise<string[]> {
    const [rows] = await this.knex().raw(
      `SELECT customer_id FROM PULSE_STRIPE_INVOICES WHERE source_id = ? AND customer_id IS NOT NULL
       UNION SELECT customer_id FROM PULSE_REV_REC_LINES WHERE source_id = ?`,
      [sourceId, sourceId],
    );
    return (rows as { customer_id: string }[]).map((r) => r.customer_id).sort();
  }

  private async load(sourceId: number, ids: string[]) {
    const k = this.knex();
    const raw = async (sql: string, args: unknown[]) =>
      ((await k.raw(sql, args))[0] as Obj[]) ?? [];
    const invoices = await raw(
      `SELECT id, customer_id, status, currency, total, raw,
              DATE_FORMAT(paid_at, ${TIME}) AS paid_at, DATE_FORMAT(finalized_at, ${TIME}) AS finalized_at
         FROM PULSE_STRIPE_INVOICES WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const lines = await raw(
      `SELECT invoice_id, id, customer_id, subscription_id, amount, discount_amount, currency,
              DATE_FORMAT(period_start, ${TIME}) AS period_start, DATE_FORMAT(period_end, ${TIME}) AS period_end
         FROM PULSE_STRIPE_INVOICE_LINES WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const refunds = await raw(
      `SELECT r.id, c.invoice_id, COALESCE(r.customer_id, c.customer_id) AS customer_id, r.amount, r.status,
              DATE_FORMAT(r.created, ${TIME}) AS created
         FROM PULSE_STRIPE_REFUNDS r
         LEFT JOIN PULSE_STRIPE_CHARGES c ON c.source_id = r.source_id AND c.id = r.charge_id
        WHERE r.source_id = ? AND COALESCE(r.customer_id, c.customer_id) IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const subs = await raw(
      `SELECT id, customer_id, DATE_FORMAT(ended_at, ${TIME}) AS ended_at
         FROM PULSE_STRIPE_SUBSCRIPTIONS WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
      [sourceId, ...ids],
    );
    const group = <T>(rows: Obj[], map: (r: Obj) => T) => {
      const out = new Map<string, T[]>();
      for (const r of rows) {
        const c = String(r.customer_id ?? '');
        out.set(c, [...(out.get(c) ?? []), map(r)]);
      }
      return out;
    };
    const inv = group(
      invoices,
      (r) => ({ ...r, raw: json(r.raw) }) as unknown as RevInvoiceRow,
    );
    const lin = group(lines, (r) => r as unknown as RevLineRow);
    const ref = group(refunds, (r) => r as unknown as RevRefundRow);
    const sub = group(subs, (r) => r as unknown as RevSubscriptionRow);
    return ids.map((id) => ({
      id,
      rows: {
        invoices: inv.get(id) ?? [],
        lines: lin.get(id) ?? [],
        refunds: ref.get(id) ?? [],
        subscriptions: sub.get(id) ?? [],
      },
    }));
  }

  private async write(
    sourceId: number,
    ids: string[],
    results: { id: string; r: ReturnType<typeof schedule> }[],
  ) {
    await this.knex().transaction(async (trx) => {
      for (const t of TABLES)
        await trx.raw(
          `DELETE FROM ${t} WHERE source_id = ? AND customer_id IN (${inList(ids)})`,
          [sourceId, ...ids],
        );
      const insert = async (sql: string, cols: number, list: unknown[][]) => {
        for (let i = 0; i < list.length; i += 500) {
          const chunk = list.slice(i, i + 500);
          await trx.raw(
            `${sql} VALUES ${chunk.map(() => `(${Array(cols).fill('?').join(', ')})`).join(', ')}`,
            chunk.flat(),
          );
        }
      };
      const all = results.map((x) => x.r);
      await insert(
        'INSERT INTO PULSE_REV_REC_LINES (source_id, invoice_id, line_id, customer_id, subscription_id, billed_day, amount, refunded)',
        8,
        all.flatMap((r) =>
          r.lines.map((l) => [
            sourceId,
            l.invoiceId,
            l.lineId,
            l.customerId,
            l.subscriptionId,
            l.billedDay,
            l.amount,
            l.refunded,
          ]),
        ),
      );
      await insert(
        'INSERT INTO PULSE_REV_REC_MONTHS (source_id, invoice_id, line_id, customer_id, billed_month, month, amount)',
        7,
        all.flatMap((r) =>
          r.lines.flatMap((l) =>
            l.months.map((m) => [
              sourceId,
              l.invoiceId,
              l.lineId,
              l.customerId,
              `${l.billedMonth}-01`,
              `${m.month}-01`,
              m.amount,
            ]),
          ),
        ),
      );
      await insert(
        'INSERT INTO PULSE_REV_REC_REFUNDS (source_id, refund_id, invoice_id, customer_id, day, amount)',
        6,
        all.flatMap((r) =>
          r.refunds.map((x) => [
            sourceId,
            x.refundId,
            x.invoiceId,
            x.customerId,
            x.day,
            x.amount,
          ]),
        ),
      );
      await insert(
        'INSERT INTO PULSE_REV_REC_CREDITS (source_id, customer_id, day, credit)',
        4,
        all.flatMap((r) =>
          r.credits.map((c) => [sourceId, c.customerId, c.day, c.credit]),
        ),
      );
    });
  }

  /** Build these customers (every customer when `ids` is null). */
  public async build(
    ids: string[] | null = null,
  ): Promise<RevRecBuildSummary | null> {
    const source = await this.sources.current();
    if (!source) return null;
    const opts = await this.meta();
    const all = ids ?? (await this.customerIds(source.id));
    let lines = 0;
    for (let i = 0; i < all.length; i += BATCH) {
      const batchIds = all.slice(i, i + BATCH);
      const batch = await this.load(source.id, batchIds);
      const results = batch.map(({ id, rows }) => ({
        id,
        r: schedule(toRevInput(rows, opts)),
      }));
      await this.write(source.id, batchIds, results);
      lines += results.reduce((a, x) => a + x.r.lines.length, 0);
    }
    await this.knex().raw(
      'UPDATE PULSE_STRIPE_SOURCES SET revrec_built_at = ? WHERE id = ?',
      [mysqlTime(new Date().toISOString()), source.id],
    );
    return { customers: all.length, lines };
  }

  /** Delete every schedule row of a source (Stripe was disconnected). Journals stay: they are the books. */
  public async remove(sourceId: number) {
    for (const t of [...TABLES, 'PULSE_REV_REC_POSTINGS'])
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
