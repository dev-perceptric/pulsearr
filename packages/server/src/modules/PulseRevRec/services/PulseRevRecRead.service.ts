// PulseARR B4: the revenue recognition reports, read from the built rows (pulse_rev_rec_*). Money goes out in
// whole currency units.
import { BadRequestException, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { dayIn, toMajor } from '@/modules/PulseStripe/lib/books';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import { lastDay } from '../lib/posting';
import { RevMonthOut, monthTotals, nextMonth } from '../lib/schedule';
import { PulseRevRecBuildService } from './PulseRevRecBuild.service';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const addMonths = (m: string, n: number) => {
  const [y, mm] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mm - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

/** Customers shown in the deferred revenue report. */
const DEFERRED_ROWS = 500;

@Injectable()
export class PulseRevRecReadService {
  /** Tests fix "now". */
  public now: () => Date = () => new Date();

  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly build: PulseRevRecBuildService,
  ) {}

  private knex(): Knex {
    return this.sources.knex();
  }

  /** This month in the company's time zone, as YYYY-MM. */
  public async thisMonth(): Promise<string> {
    const { timeZone } = await this.build.meta();
    return dayIn(this.now().toISOString(), timeZone).slice(0, 7);
  }

  private month(v: string | undefined, fallback: string) {
    if (v == null || v === '') return fallback;
    if (!MONTH.test(v))
      throw new BadRequestException('Use months like 2026-03.');
    return v;
  }

  private async sumBy(sql: string, args: unknown[]) {
    const [rows] = await this.knex().raw(sql, args);
    return new Map(
      (rows as { m: string; v: unknown }[]).map((r) => [r.m, Number(r.v)]),
    );
  }

  /** Every month: billed, refunded, earned, and deferred revenue and customer credit at its end (cents). */
  public async months(sourceId: number): Promise<RevMonthOut[]> {
    const billed = await this.sumBy(
      "SELECT DATE_FORMAT(billed_day, '%Y-%m') AS m, SUM(amount) AS v FROM PULSE_REV_REC_LINES WHERE source_id = ? GROUP BY m",
      [sourceId],
    );
    const refunded = await this.sumBy(
      "SELECT DATE_FORMAT(day, '%Y-%m') AS m, SUM(amount) AS v FROM PULSE_REV_REC_REFUNDS WHERE source_id = ? GROUP BY m",
      [sourceId],
    );
    const recognized = await this.sumBy(
      "SELECT DATE_FORMAT(month, '%Y-%m') AS m, SUM(amount) AS v FROM PULSE_REV_REC_MONTHS WHERE source_id = ? GROUP BY m",
      [sourceId],
    );
    const [credits] = await this.knex().raw(
      "SELECT customer_id, DATE_FORMAT(day, '%Y-%m-%d') AS day, credit FROM PULSE_REV_REC_CREDITS WHERE source_id = ? ORDER BY day",
      [sourceId],
    );
    return monthTotals(
      { billed, refunded, recognized },
      (credits as any[]).map((c) => ({
        customerId: c.customer_id,
        day: c.day,
        credit: Number(c.credit),
      })),
      `${await this.thisMonth()}-01`,
    );
  }

  private major(currency: string) {
    return (v: number) => toMajor(v, currency);
  }

  /** Month by month totals, for the settings card and the report headers. */
  public async summary() {
    const source = await this.sources.current();
    const { currency } = await this.build.meta();
    if (!source) return { connected: false, currency };
    const months = await this.months(source.id);
    const m = this.major(currency);
    const now = await this.thisMonth();
    const current = months.find((x) => x.month === now) ??
      [...months].reverse().find((x) => x.month <= now) ?? {
        deferred: 0,
        credit: 0,
      };
    return {
      connected: true,
      currency,
      month: now,
      deferred: m(current.deferred),
      credit: m(current.credit),
      months: months.map((x) => ({
        month: x.month,
        billed: m(x.billed),
        refunded: m(x.refunded),
        recognized: m(x.recognized),
        deferred: m(x.deferred),
        credit: m(x.credit),
      })),
      built_at: source.revrecBuiltAt ?? null,
    };
  }

  /** What each customer has paid for and not received yet, at the end of a month, and when it will be earned. */
  public async deferred(monthIn?: string) {
    const source = await this.sources.current();
    const { currency } = await this.build.meta();
    const now = await this.thisMonth();
    const month = this.month(monthIn, now);
    if (!source)
      return { connected: false, currency, month, totals: null, customers: [] };
    const end = lastDay(month);
    const first = `${month}-01`;
    const k = this.knex();
    const [rows] = await k.raw(
      `SELECT x.customer_id, s.name, s.email,
              SUM(x.billed) AS billed, SUM(x.refunded) AS refunded, SUM(x.earned) AS earned,
              SUM(x.next3) AS next3, SUM(x.next12) AS next12, SUM(x.later) AS later, SUM(x.refunded_later) AS refunded_later
         FROM (
           SELECT customer_id, amount AS billed, 0 AS refunded, 0 AS earned, 0 AS next3, 0 AS next12, 0 AS later, 0 AS refunded_later
             FROM PULSE_REV_REC_LINES WHERE source_id = ? AND billed_day <= ?
           UNION ALL
           SELECT customer_id, 0, amount, 0, 0, 0, 0, 0 FROM PULSE_REV_REC_REFUNDS WHERE source_id = ? AND day <= ?
           UNION ALL
           SELECT customer_id, 0, 0, 0, 0, 0, 0, amount FROM PULSE_REV_REC_REFUNDS
            WHERE source_id = ? AND day > ? AND invoice_id IN (SELECT invoice_id FROM PULSE_REV_REC_LINES WHERE source_id = ? AND billed_day <= ?)
           UNION ALL
           SELECT customer_id, 0, 0,
                  CASE WHEN month <= ? THEN amount ELSE 0 END,
                  CASE WHEN month > ? AND month <= ? THEN amount ELSE 0 END,
                  CASE WHEN month > ? AND month <= ? THEN amount ELSE 0 END,
                  CASE WHEN month > ? THEN amount ELSE 0 END,
                  0
             FROM PULSE_REV_REC_MONTHS WHERE source_id = ? AND billed_month <= ?
         ) x
         LEFT JOIN PULSE_STRIPE_CUSTOMERS s ON s.source_id = ? AND s.id = x.customer_id
        GROUP BY x.customer_id, s.name, s.email`,
      [
        source.id,
        end,
        source.id,
        end,
        source.id,
        end,
        source.id,
        end,
        first,
        first,
        `${addMonths(month, 3)}-01`,
        `${addMonths(month, 3)}-01`,
        `${addMonths(month, 12)}-01`,
        `${addMonths(month, 12)}-01`,
        source.id,
        first,
        source.id,
      ],
    );
    const [creditRows] = await k.raw(
      `SELECT c.customer_id, c.credit FROM PULSE_REV_REC_CREDITS c
        JOIN (SELECT customer_id, MAX(day) AS day FROM PULSE_REV_REC_CREDITS WHERE source_id = ? AND day <= ? GROUP BY customer_id) l
          ON l.customer_id = c.customer_id AND l.day = c.day
        WHERE c.source_id = ?`,
      [source.id, end, source.id],
    );
    const credit = new Map(
      (creditRows as any[]).map((r) => [r.customer_id, Number(r.credit)]),
    );
    const m = this.major(currency);
    const list = (rows as any[])
      .map((r) => {
        const deferred =
          Number(r.billed) - Number(r.refunded) - Number(r.earned);
        return {
          id: r.customer_id as string,
          name: (r.name as string) ?? null,
          email: (r.email as string) ?? null,
          deferred,
          next3: Number(r.next3),
          next12: Number(r.next12),
          later: Number(r.later),
          refundedLater: Number(r.refunded_later),
          credit: credit.get(r.customer_id) ?? 0,
        };
      })
      .filter((r) => r.deferred || r.credit);
    for (const [id, c] of credit)
      if (c && !list.some((r) => r.id === id))
        list.push({
          id,
          name: null,
          email: null,
          deferred: 0,
          next3: 0,
          next12: 0,
          later: 0,
          refundedLater: 0,
          credit: c,
        });
    list.sort((a, b) => b.deferred + b.credit - (a.deferred + a.credit));
    const total = (k: keyof (typeof list)[number]) =>
      list.reduce((a, r) => a + (r[k] as number), 0);
    const out = (r: (typeof list)[number]) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      deferred: m(r.deferred),
      next_three_months: m(r.next3),
      months_four_to_twelve: m(r.next12),
      later: m(r.later),
      refunded_later: m(r.refundedLater),
      credit: m(r.credit),
    });
    return {
      connected: true,
      currency,
      month,
      as_of: end,
      count: list.length,
      totals: {
        deferred: m(total('deferred')),
        next_three_months: m(total('next3')),
        months_four_to_twelve: m(total('next12')),
        later: m(total('later')),
        refunded_later: m(total('refundedLater')),
        credit: m(total('credit')),
      },
      customers: list.slice(0, DEFERRED_ROWS).map(out),
    };
  }

  /**
   * The revenue waterfall: one row per month of billing, one column per month of revenue. Rows from `from` to `to`;
   * columns from `from` to 12 months after `to`, then "later".
   */
  public async waterfall(fromIn?: string, toIn?: string) {
    const source = await this.sources.current();
    const { currency } = await this.build.meta();
    const now = await this.thisMonth();
    const to = this.month(toIn, now);
    const from = this.month(fromIn, addMonths(to, -11));
    if (from > to)
      throw new BadRequestException('The first month is after the last.');
    if (addMonths(from, 36) <= to)
      throw new BadRequestException('Pick 36 months or fewer.');
    const lastCol = addMonths(to, 12);
    const columns: string[] = [];
    for (let c = from; c <= lastCol; c = nextMonth(c)) columns.push(c);
    if (!source)
      return { connected: false, currency, from, to, columns, rows: [] };
    const k = this.knex();
    const [cells] = await k.raw(
      `SELECT DATE_FORMAT(billed_month, '%Y-%m') AS b, DATE_FORMAT(month, '%Y-%m') AS m, SUM(amount) AS v
         FROM PULSE_REV_REC_MONTHS WHERE source_id = ? AND month >= ?
        GROUP BY b, m`,
      [source.id, `${from}-01`],
    );
    const billed = await this.sumBy(
      "SELECT DATE_FORMAT(billed_day, '%Y-%m') AS m, SUM(amount) AS v FROM PULSE_REV_REC_LINES WHERE source_id = ? AND billed_day >= ? AND billed_day <= ? GROUP BY m",
      [source.id, `${from}-01`, lastDay(to)],
    );
    const refunded = await this.sumBy(
      `SELECT DATE_FORMAT(l.billed_day, '%Y-%m') AS m, SUM(r.amount) AS v
         FROM PULSE_REV_REC_REFUNDS r
         JOIN (SELECT DISTINCT invoice_id, billed_day FROM PULSE_REV_REC_LINES WHERE source_id = ?) l ON l.invoice_id = r.invoice_id
        WHERE r.source_id = ? AND l.billed_day >= ? AND l.billed_day <= ? GROUP BY m`,
      [source.id, source.id, `${from}-01`, lastDay(to)],
    );
    const m = this.major(currency);
    type Row = { cells: Map<string, number>; later: number };
    const blank = (): Row => ({ cells: new Map(), later: 0 });
    const rows = new Map<string, Row>();
    const earlier = blank();
    for (const c of cells as { b: string; m: string; v: unknown }[]) {
      if (c.b > to) continue;
      const row =
        c.b < from
          ? earlier
          : (rows.get(c.b) ?? rows.set(c.b, blank()).get(c.b)!);
      const v = Number(c.v);
      if (c.m > lastCol) row.later += v;
      else row.cells.set(c.m, (row.cells.get(c.m) ?? 0) + v);
    }
    const out = (
      label: string,
      r: Row,
      b: number | null,
      ref: number | null,
    ) => ({
      billed_month: label,
      billed: b == null ? null : m(b),
      refunded: ref == null ? null : m(ref),
      cells: columns.map((c) => m(r.cells.get(c) ?? 0)),
      later: m(r.later),
    });
    const list = [];
    for (let b = from; b <= to; b = nextMonth(b))
      list.push(
        out(
          b,
          rows.get(b) ?? blank(),
          billed.get(b) ?? 0,
          refunded.get(b) ?? 0,
        ),
      );
    const totals = columns.map(
      (c) =>
        (earlier.cells.get(c) ?? 0) +
        [...rows.values()].reduce((a, r) => a + (r.cells.get(c) ?? 0), 0),
    );
    return {
      connected: true,
      currency,
      from,
      to,
      columns,
      earlier: out('earlier', earlier, null, null),
      rows: list,
      totals: totals.map(m),
      totals_later: m(
        earlier.later + [...rows.values()].reduce((a, r) => a + r.later, 0),
      ),
    };
  }
}
