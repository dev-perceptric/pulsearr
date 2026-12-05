// PulseARR B3: what the home dashboard and the customer pages show. Everything is read from the built rows
// (pulse_mrr_*), so it stays fast however many customers there are. Money goes out in whole currency units
// (dollars), rates as fractions.
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Knex } from 'knex';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import { toMajor } from '@/modules/PulseStripe/lib/books';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import {
  CustomerDayIn,
  Daily,
  DailyRow,
  METRIC_IDS,
  MetricId,
  cashRunway,
  periods,
  previousWindow,
  retention,
  windowMetrics,
} from '../lib/metrics';
import { dayText, parseDay } from '../lib/mrr/days';
import { PulseMetricsBuildService } from './PulseMetricsBuild.service';

const MONEY = new Set<MetricId>([
  'mrr',
  'arr',
  'net_new_mrr',
  'new_mrr',
  'expansion_mrr',
  'reactivation_mrr',
  'contraction_mrr',
  'churned_mrr',
  'arpu',
  'ltv',
]);

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const PAGE = 50;

@Injectable()
export class PulseMetricsReadService {
  constructor(
    private readonly sources: PulseStripeSourceService,
    private readonly tenancy: TenancyContext,
    private readonly build: PulseMetricsBuildService,
  ) {}

  private knex(): Knex {
    return this.sources.knex();
  }

  private async currency(): Promise<string> {
    const m = await this.tenancy.getTenantMetadata();
    return String(m?.baseCurrency || 'USD').toLowerCase();
  }

  private day(v: string | undefined, fallback: string): string {
    if (v == null || v === '') return fallback;
    if (!DAY.test(v))
      throw new BadRequestException('Use dates like 2026-01-31.');
    try {
      parseDay(v);
    } catch {
      throw new BadRequestException(`${v} is not a real date.`);
    }
    return v;
  }

  /** Cash in bank and cash accounts at the end of a day, in currency units (cash-basis and general ledger rows). */
  private async cashAt(day: string): Promise<number> {
    const [rows] = await this.knex().raw(
      `SELECT COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) AS v
         FROM ACCOUNTS_TRANSACTIONS t JOIN ACCOUNTS a ON a.id = t.account_id
        WHERE a.account_type IN ('bank', 'cash') AND t.date <= ? AND (t.basis IS NULL OR t.basis = 'cash')`,
      [day],
    );
    return Math.round(Number((rows as any[])[0]?.v ?? 0) * 100) / 100;
  }

  private async cash(today: string) {
    const d = new Date(`${today}T00:00:00Z`);
    const back = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 3, d.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);
    const [now, before] = [await this.cashAt(today), await this.cashAt(back)];
    const r = cashRunway(Math.round(now * 100), Math.round(before * 100));
    return {
      cash: now,
      burn: r.burn == null ? null : r.burn / 100,
      runway_months:
        r.runwayMonths == null ? null : Math.round(r.runwayMonths * 10) / 10,
    };
  }

  private async dailyRows(sourceId: number): Promise<DailyRow[]> {
    const [rows] = await this.knex().raw(
      `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, mrr, new_mrr, expansion_mrr, reactivation_mrr, contraction_mrr, churned_mrr,
              active_customers, new_customers, reactivated_customers, churned_customers
         FROM PULSE_MRR_DAILY WHERE source_id = ? ORDER BY day`,
      [sourceId],
    );
    return (rows as any[]).map((r) => ({
      day: r.day,
      mrr: Number(r.mrr),
      newMrr: Number(r.new_mrr),
      expansionMrr: Number(r.expansion_mrr),
      reactivationMrr: Number(r.reactivation_mrr),
      contractionMrr: Number(r.contraction_mrr),
      churnedMrr: Number(r.churned_mrr),
      activeCustomers: Number(r.active_customers),
      newCustomers: Number(r.new_customers),
      reactivatedCustomers: Number(r.reactivated_customers),
      churnedCustomers: Number(r.churned_customers),
    }));
  }

  /** The customers' MRR days that touch [from - 1, to]. */
  private async customerDays(
    sourceId: number,
    from: string,
    to: string,
  ): Promise<CustomerDayIn[]> {
    const [rows] = await this.knex().raw(
      `SELECT customer_id, DATE_FORMAT(from_day, '%Y-%m-%d') AS f, DATE_FORMAT(to_day, '%Y-%m-%d') AS t, mrr
         FROM PULSE_MRR_CUSTOMER_DAYS
        WHERE source_id = ? AND from_day <= ? AND (to_day IS NULL OR to_day >= ?) AND mrr > 0`,
      [sourceId, to, from],
    );
    return (rows as any[]).map((r) => ({
      customerId: r.customer_id,
      from: r.f,
      to: r.t,
      mrr: Number(r.mrr),
    }));
  }

  /** The home dashboard: every metric over [from, to] and the window before it, 12 months of MRR, and cash. */
  public async overview(fromIn?: string, toIn?: string) {
    const today = this.build.today();
    const to = this.day(toIn, today);
    const from = this.day(fromIn, dayText(parseDay(to) - 29));
    if (from > to)
      throw new BadRequestException('The start date is after the end date.');
    const prev = previousWindow(from, to);
    const currency = await this.currency();
    const cash = await this.cash(today);
    const source = await this.sources.current();
    if (!source)
      return { connected: false, currency, from, to, previous: prev, cash };

    const daily = new Daily(await this.dailyRows(source.id));
    const days = await this.customerDays(source.id, prev.from, to);
    const cur = windowMetrics(daily, from, to, retention(days, from, to));
    const before = windowMetrics(
      daily,
      prev.from,
      prev.to,
      retention(days, prev.from, prev.to),
    );
    const money = (id: MetricId, v: number | null) =>
      v == null ? null : MONEY.has(id) ? toMajor(Math.round(v), currency) : v;
    const metrics = Object.fromEntries(
      METRIC_IDS.map((id) => [
        id,
        { value: money(id, cur[id]), previous: money(id, before[id]) },
      ]),
    );

    // The last 12 months, month by month.
    const t = new Date(`${to}T00:00:00Z`);
    const start = new Date(
      Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 11, 1),
    )
      .toISOString()
      .slice(0, 10);
    const series = periods(start, to, 'month').map((p) => {
      const m = windowMetrics(daily, p.from, p.to, { nrr: null, grr: null });
      const major = (v: number) => toMajor(v, currency);
      return {
        period: p.label,
        mrr: major(m.mrr ?? 0),
        new_mrr: major(m.new_mrr ?? 0),
        expansion_mrr: major(m.expansion_mrr ?? 0),
        reactivation_mrr: major(m.reactivation_mrr ?? 0),
        contraction_mrr: major(m.contraction_mrr ?? 0),
        churned_mrr: major(m.churned_mrr ?? 0),
        active_customers: m.active_customers,
      };
    });
    const [errs] = await this.knex().raw(
      'SELECT COUNT(*) AS n FROM PULSE_MRR_CUSTOMERS WHERE source_id = ? AND error IS NOT NULL',
      [source.id],
    );
    return {
      connected: true,
      importing: source.status === 'importing',
      currency,
      from,
      to,
      previous: prev,
      metrics,
      series,
      cash,
      built_at: source.metricsBuiltAt ?? null,
      error: source.metricsError ?? null,
      customers_not_counted: Number((errs as any[])[0]?.n ?? 0),
    };
  }

  /** Customers by MRR, largest first. `search` matches name, email or Stripe id. */
  public async customers(search = '', page = 1) {
    const source = await this.sources.current();
    const currency = await this.currency();
    if (!source)
      return { currency, total: 0, page: 1, page_size: PAGE, customers: [] };
    const p = Math.max(1, Math.floor(Number(page) || 1));
    const q = search.trim().slice(0, 100);
    const where = q
      ? 'AND (c.customer_id LIKE ? OR s.name LIKE ? OR s.email LIKE ?)'
      : '';
    const like = `%${q.replace(/[\\%_]/g, (x) => `\\${x}`)}%`;
    const args = q ? [like, like, like] : [];
    const [count] = await this.knex().raw(
      `SELECT COUNT(*) AS n FROM PULSE_MRR_CUSTOMERS c LEFT JOIN PULSE_STRIPE_CUSTOMERS s ON s.source_id = c.source_id AND s.id = c.customer_id
        WHERE c.source_id = ? ${where}`,
      [source.id, ...args],
    );
    const [rows] = await this.knex().raw(
      `SELECT c.customer_id, s.name, s.email, c.mrr, c.native_currency, c.mrr_native,
              DATE_FORMAT(c.first_day, '%Y-%m-%d') AS first_day, DATE_FORMAT(c.last_change, '%Y-%m-%d') AS last_change, c.error
         FROM PULSE_MRR_CUSTOMERS c LEFT JOIN PULSE_STRIPE_CUSTOMERS s ON s.source_id = c.source_id AND s.id = c.customer_id
        WHERE c.source_id = ? ${where}
        ORDER BY c.mrr DESC, c.customer_id
        LIMIT ? OFFSET ?`,
      [source.id, ...args, PAGE, (p - 1) * PAGE],
    );
    return {
      currency,
      total: Number((count as any[])[0]?.n ?? 0),
      page: p,
      page_size: PAGE,
      customers: (rows as any[]).map((r) => ({
        id: r.customer_id,
        name: r.name ?? null,
        email: r.email ?? null,
        mrr: toMajor(Number(r.mrr), currency),
        native_currency: r.native_currency,
        mrr_native: r.native_currency
          ? toMajor(Number(r.mrr_native), r.native_currency)
          : null,
        first_day: r.first_day,
        last_change: r.last_change,
        error: r.error,
      })),
    };
  }

  /** One customer: MRR now, its MRR history, its movements and its subscriptions. */
  public async customer(id: string) {
    const source = await this.sources.current();
    if (!source) throw new NotFoundException('Connect Stripe first.');
    const currency = await this.currency();
    const k = this.knex();
    const [[head]] = (await k.raw(
      `SELECT c.customer_id, s.name, s.email, c.mrr, c.native_currency, c.mrr_native, c.error,
              DATE_FORMAT(c.first_day, '%Y-%m-%d') AS first_day
         FROM PULSE_MRR_CUSTOMERS c LEFT JOIN PULSE_STRIPE_CUSTOMERS s ON s.source_id = c.source_id AND s.id = c.customer_id
        WHERE c.source_id = ? AND c.customer_id = ?`,
      [source.id, id],
    )) as any[];
    if (!head) throw new NotFoundException('No such customer.');
    const [days] = await k.raw(
      `SELECT DATE_FORMAT(from_day, '%Y-%m-%d') AS f, DATE_FORMAT(to_day, '%Y-%m-%d') AS t, mrr, mrr_native, native_currency
         FROM PULSE_MRR_CUSTOMER_DAYS WHERE source_id = ? AND customer_id = ? ORDER BY from_day`,
      [source.id, id],
    );
    const [moves] = await k.raw(
      `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, kind, amount, mrr_before, mrr_after, original_amount, original_currency, rate,
              subscription_id, cause_type, cause_id
         FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? AND customer_id = ? ORDER BY at, id`,
      [source.id, id],
    );
    const [subs] = await k.raw(
      `SELECT id, status, currency, DATE_FORMAT(start_date, '%Y-%m-%d') AS start_day, DATE_FORMAT(ended_at, '%Y-%m-%d') AS ended_day,
              DATE_FORMAT(current_period_end, '%Y-%m-%d') AS renews, cancel_at_period_end
         FROM PULSE_STRIPE_SUBSCRIPTIONS WHERE source_id = ? AND customer_id = ? ORDER BY created DESC`,
      [source.id, id],
    );
    const major = (v: unknown, cur = currency) => toMajor(Number(v), cur);
    return {
      currency,
      id: head.customer_id,
      name: head.name ?? null,
      email: head.email ?? null,
      mrr: major(head.mrr),
      native_currency: head.native_currency,
      mrr_native: head.native_currency
        ? major(head.mrr_native, head.native_currency)
        : null,
      first_day: head.first_day,
      error: head.error,
      history: (days as any[]).map((d) => ({
        from: d.f,
        to: d.t,
        mrr: major(d.mrr),
      })),
      movements: (moves as any[]).map((m) => ({
        day: m.day,
        kind: m.kind,
        amount: major(m.amount),
        mrr_before: major(m.mrr_before),
        mrr_after: major(m.mrr_after),
        original_amount: major(m.original_amount, m.original_currency),
        original_currency: m.original_currency,
        rate: m.rate,
        subscription_id: m.subscription_id,
        cause: { type: m.cause_type, id: m.cause_id },
      })),
      subscriptions: (subs as any[]).map((s) => ({
        id: s.id,
        status: s.status,
        currency: s.currency,
        start_day: s.start_day,
        ended_day: s.ended_day,
        renews: s.renews,
        cancel_at_period_end: !!s.cancel_at_period_end,
      })),
    };
  }
}
