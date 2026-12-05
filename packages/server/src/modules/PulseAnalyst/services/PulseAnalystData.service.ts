// PulseARR B7: the numbers behind "what changed": each account's effect on profit and on cash, cash at the end of the
// month, and MRR with its movements. Read straight from the ledger and the MRR tables.
import { Inject, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { AccountingBasis } from '@/common/types/AccountingBasis';
import { Account } from '@/modules/Accounts/models/Account.model';
import { AccountingBasisService } from '@/modules/FinancialStatements/common/AccountingBasisService';
import { addMonths, lastDay } from '@/modules/PulseClose/lib/period';
import { dayIn, toMajor } from '@/modules/PulseStripe/lib/books';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import {
  AccountMonth,
  MonthFacts,
  MrrCustomerMove,
  buildFacts,
  mrrFacts,
  round2,
} from '../lib/changes';

const PROFIT_TYPES = [
  'income',
  'other-income',
  'cost-of-goods-sold',
  'expense',
  'other-expense',
];

const CASH_TYPES = ['bank', 'cash'];

const list = (xs: string[]) => xs.map((x) => `'${x}'`).join(', ');

@Injectable()
export class PulseAnalystDataService {
  constructor(
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
    private readonly tenancy: TenancyContext,
    private readonly basis: AccountingBasisService,
    private readonly sources: PulseStripeSourceService,
  ) {}

  knex(): Knex {
    return this.accountModel().knex();
  }

  private async rows<T = Record<string, any>>(sql: string, args: unknown[]) {
    return (await this.knex().raw(sql, args))[0] as T[];
  }

  async meta() {
    const m = await this.tenancy.getTenantMetadata();
    return {
      currency: String(m?.baseCurrency || 'USD').toUpperCase(),
      timezone: m?.timezone || 'UTC',
    };
  }

  /** The current month in the company's time zone, as YYYY-MM. */
  async thisMonth(): Promise<string> {
    return dayIn(new Date().toISOString(), (await this.meta()).timezone).slice(
      0,
      7,
    );
  }

  private toRows(list: any[]): AccountMonth[] {
    return list.map((r) => ({
      accountId: Number(r.id),
      name: String(r.name),
      type: String(r.type),
      current: round2(Number(r.cur)),
      previous: round2(Number(r.prev)),
    }));
  }

  /** Each income and cost account's effect on profit in the month and the month before (income positive). */
  async profitRows(
    month: string,
    basis: AccountingBasis,
  ): Promise<AccountMonth[]> {
    const prev = addMonths(month, -1);
    const found = await this.rows(
      `SELECT a.id, a.name, a.account_type AS type,
              SUM(CASE WHEN t.date >= ? THEN t.credit - t.debit ELSE 0 END) AS cur,
              SUM(CASE WHEN t.date < ? THEN t.credit - t.debit ELSE 0 END) AS prev
         FROM ACCOUNTS_TRANSACTIONS t JOIN ACCOUNTS a ON a.id = t.account_id
        WHERE a.account_type IN (${list(PROFIT_TYPES)}) AND t.date BETWEEN ? AND ?
          AND (t.basis IS NULL OR t.basis = ?)
        GROUP BY a.id, a.name, a.account_type`,
      [`${month}-01`, `${month}-01`, `${prev}-01`, lastDay(month), basis],
    );
    return this.toRows(found);
  }

  /**
   * Each account's effect on cash in the month and the month before (money in positive): the other side of every entry
   * that moved a bank or cash account. Moves between bank accounts cancel out.
   */
  async cashRows(month: string): Promise<AccountMonth[]> {
    const prev = addMonths(month, -1);
    const found = await this.rows(
      `SELECT a.id, a.name, a.account_type AS type,
              SUM(CASE WHEN c.date >= ? THEN o.credit - o.debit ELSE 0 END) AS cur,
              SUM(CASE WHEN c.date < ? THEN o.credit - o.debit ELSE 0 END) AS prev
         FROM (SELECT t.reference_type, t.reference_id, MIN(t.date) AS date
                 FROM ACCOUNTS_TRANSACTIONS t JOIN ACCOUNTS b ON b.id = t.account_id
                WHERE b.account_type IN (${list(CASH_TYPES)}) AND t.date BETWEEN ? AND ?
                  AND (t.basis IS NULL OR t.basis = 'cash')
                GROUP BY t.reference_type, t.reference_id) c
         JOIN ACCOUNTS_TRANSACTIONS o ON o.reference_type = c.reference_type AND o.reference_id = c.reference_id
              AND (o.basis IS NULL OR o.basis = 'cash')
         JOIN ACCOUNTS a ON a.id = o.account_id AND a.account_type NOT IN (${list(CASH_TYPES)})
        GROUP BY a.id, a.name, a.account_type`,
      [`${month}-01`, `${month}-01`, `${prev}-01`, lastDay(month)],
    );
    return this.toRows(found);
  }

  /** Cash in bank and cash accounts at the end of a day. */
  async cashAt(day: string): Promise<number> {
    const [r] = await this.rows(
      `SELECT COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) AS v
         FROM ACCOUNTS_TRANSACTIONS t JOIN ACCOUNTS a ON a.id = t.account_id
        WHERE a.account_type IN (${list(CASH_TYPES)}) AND t.date <= ? AND (t.basis IS NULL OR t.basis = 'cash')`,
      [day],
    );
    return round2(Number(r?.v ?? 0));
  }

  /** MRR at the end of the month and the month before, the month's movements, and the customers who moved most. */
  async mrr(month: string, currency: string): Promise<MonthFacts['mrr']> {
    const source = await this.sources.current();
    if (!source) return null;
    const prev = addMonths(month, -1);
    const end = lastDay(month);
    const prevEnd = lastDay(prev);
    const at = async (day: string) => {
      const [r] = await this.rows(
        'SELECT mrr FROM PULSE_MRR_DAILY WHERE source_id = ? AND day <= ? ORDER BY day DESC LIMIT 1',
        [source.id, day],
      );
      return Number(r?.mrr ?? 0);
    };
    const [sums] = await this.rows(
      `SELECT COALESCE(SUM(new_mrr), 0) AS n, COALESCE(SUM(expansion_mrr), 0) AS e, COALESCE(SUM(reactivation_mrr), 0) AS r,
              COALESCE(SUM(contraction_mrr), 0) AS c, COALESCE(SUM(churned_mrr), 0) AS x
         FROM PULSE_MRR_DAILY WHERE source_id = ? AND day BETWEEN ? AND ?`,
      [source.id, `${month}-01`, end],
    );
    const moves = await this.rows(
      `SELECT m.customer_id, s.name, SUM(m.amount) AS amount, GROUP_CONCAT(DISTINCT m.kind ORDER BY m.kind) AS kinds
         FROM PULSE_MRR_MOVEMENTS m
         LEFT JOIN PULSE_STRIPE_CUSTOMERS s ON s.source_id = m.source_id AND s.id = m.customer_id
        WHERE m.source_id = ? AND m.day BETWEEN ? AND ?
        GROUP BY m.customer_id, s.name
        ORDER BY ABS(SUM(m.amount)) DESC
        LIMIT 10`,
      [source.id, `${month}-01`, end],
    );
    const major = (v: unknown) =>
      toMajor(Number(v ?? 0), currency.toLowerCase());
    const customers: MrrCustomerMove[] = moves.map((r) => ({
      customerId: String(r.customer_id),
      name: r.name ?? null,
      change: major(r.amount),
      kinds: String(r.kinds ?? '')
        .split(',')
        .filter(Boolean),
    }));
    return mrrFacts(
      major(await at(end)),
      major(await at(prevEnd)),
      {
        new: major(sums?.n),
        expansion: major(sums?.e),
        reactivation: major(sums?.r),
        contraction: major(sums?.c),
        churned: major(sums?.x),
      },
      customers,
    );
  }

  /** Everything the monthly note and the analyst's "what changed" tool need. */
  async facts(month: string): Promise<MonthFacts & { basis: AccountingBasis }> {
    const { currency } = await this.meta();
    const basis = await this.basis.resolve();
    return {
      ...buildFacts({
        month,
        previousMonth: addMonths(month, -1),
        currency,
        profitRows: await this.profitRows(month, basis),
        cashRows: await this.cashRows(month),
        cashAtEnd: await this.cashAt(lastDay(month)),
        mrr: await this.mrr(month, currency),
      }),
      basis,
    };
  }
}
