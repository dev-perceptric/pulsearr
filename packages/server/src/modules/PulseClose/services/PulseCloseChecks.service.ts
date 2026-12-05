// PulseARR B6: the six month-end checks. Each one reads the books as they stand at the end of the month.
//
// Money comes from the ledger (accounts_transactions, accrual basis) in the company's currency.
import { Inject, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { Account } from '@/modules/Accounts/models/Account.model';
import { prevMonth } from '@/modules/PulseRevRec/lib/posting';
import { PulseRevRecPostService } from '@/modules/PulseRevRec/services/PulseRevRecPost.service';
import { PulseStripeBooksService } from '@/modules/PulseStripe/services/PulseStripeBooks.service';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import {
  CENT,
  CheckItem,
  CloseCheck,
  MAX_ITEMS,
  RECEIPT_OVER,
  plural,
} from '../lib/checks';

const ACCRUAL = "(t.basis IS NULL OR t.basis = 'accrual')";

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface CheckContext {
  month: string;
  /** First day the close covers (see lib/period.ts closePeriod). */
  start: string;
  /** Last day of the month. */
  end: string;
  currency: string;
  /** Whether AI bookkeeping (B5) is on: where unlabeled lines are fixed. */
  aiBooks: boolean;
}

@Injectable()
export class PulseCloseChecksService {
  constructor(
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
    private readonly stripeBooks: PulseStripeBooksService,
    private readonly revrec: PulseRevRecPostService,
  ) {}

  knex(): Knex {
    return this.accountModel().knex();
  }

  private async rows<T = Record<string, any>>(
    sql: string,
    args: unknown[] = [],
  ): Promise<T[]> {
    return (await this.knex().raw(sql, args))[0] as T[];
  }

  private money(n: number, currency: string) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency.toUpperCase(),
        maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
      }).format(n);
    } catch {
      return n.toFixed(2);
    }
  }

  /** An account's ledger balance at the end of a day, debit less credit. */
  private async balance(accountId: number, day: string): Promise<number> {
    const [r] = await this.rows(
      `SELECT COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) AS v
         FROM ACCOUNTS_TRANSACTIONS t WHERE t.account_id = ? AND t.date <= ? AND ${ACCRUAL}`,
      [accountId, day],
    );
    return round2(Number(r?.v ?? 0));
  }

  async run(ctx: CheckContext): Promise<CloseCheck[]> {
    return [
      await this.unlabeled(ctx),
      await this.reconciled(ctx),
      await this.receipts(ctx),
      await this.stripeClearing(ctx),
      await this.revenueRecognition(ctx),
      await this.balances(ctx),
    ];
  }

  /** Bank lines up to the end of the month that are still not labeled (excluded and pending lines don't count). */
  async unlabeled(ctx: CheckContext): Promise<CloseCheck> {
    const where = `u.categorized = 0 AND u.excluded_at IS NULL AND (u.pending = 0 OR u.pending IS NULL) AND u.date <= ?`;
    const [c] = await this.rows(
      `SELECT COUNT(*) AS n FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS u WHERE ${where}`,
      [ctx.end],
    );
    const count = Number(c?.n ?? 0);
    const list = await this.rows(
      `SELECT u.id, DATE_FORMAT(u.date, '%Y-%m-%d') AS day, u.amount, u.payee, u.description,
              u.account_id AS bank_id, a.name AS bank_name
         FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS u LEFT JOIN ACCOUNTS a ON a.id = u.account_id
        WHERE ${where} ORDER BY u.date, u.id LIMIT ${MAX_ITEMS}`,
      [ctx.end],
    );
    const items: CheckItem[] = list.map((r) => ({
      kind: 'bank_line',
      id: r.id,
      date: r.day,
      amount: Number(r.amount),
      text: r.description || r.payee || 'Bank line',
      detail: r.bank_name ?? null,
      href: `/cashflow-accounts/${r.bank_id}/transactions`,
    }));
    return {
      id: 'unlabeled',
      title: 'Bank lines are labeled',
      status: count ? 'fail' : 'pass',
      count,
      summary: count
        ? `${plural(count, 'bank line')} up to the end of the month ${count === 1 ? 'is' : 'are'} not labeled yet.`
        : 'Every bank line up to the end of the month is labeled.',
      items,
      fix: ctx.aiBooks
        ? { label: 'Open AI bookkeeping', href: '/ai-bookkeeping' }
        : { label: 'Open bank accounts', href: '/cashflow-accounts' },
    };
  }

  /**
   * Bank and card accounts whose activity up to the end of the month is not all reconciled: the account has ledger
   * entries after its last finished reconciliation's end date (or was never reconciled).
   */
  async reconciled(ctx: CheckContext): Promise<CloseCheck> {
    const list = await this.rows(
      `SELECT a.id, a.name, a.account_type AS type,
              DATE_FORMAT((SELECT MAX(r.end_date) FROM BANK_RECONCILIATIONS r
                 WHERE r.account_id = a.id AND r.status = 'reconciled' AND r.voided_at IS NULL), '%Y-%m-%d') AS reconciled_to,
              DATE_FORMAT((SELECT MAX(t.date) FROM ACCOUNTS_TRANSACTIONS t
                 WHERE t.account_id = a.id AND t.date <= ? AND ${ACCRUAL}), '%Y-%m-%d') AS last_entry
         FROM ACCOUNTS a
        WHERE a.account_type IN ('bank', 'credit-card')
        ORDER BY a.id`,
      [ctx.end],
    );
    const open = list.filter(
      (r) =>
        r.last_entry && (!r.reconciled_to || r.reconciled_to < r.last_entry),
    );
    const items: CheckItem[] = open.map((r) => ({
      kind: 'account',
      id: r.id,
      text: r.name,
      detail: r.reconciled_to
        ? `Reconciled to ${r.reconciled_to}; activity to ${r.last_entry}`
        : `Never reconciled; activity to ${r.last_entry}`,
      href: `/cashflow-accounts/${r.id}/reconciliations`,
    }));
    const used = list.filter((r) => r.last_entry).length;
    return {
      id: 'reconciled',
      title: 'Bank and card accounts are reconciled',
      status: !used ? 'skip' : open.length ? 'fail' : 'pass',
      count: open.length,
      summary: !used
        ? 'No bank or card account has activity yet.'
        : open.length
          ? `${plural(open.length, 'account')} ${open.length === 1 ? 'has' : 'have'} activity that is not reconciled.`
          : 'Every bank and card account is reconciled through its last activity.',
      items,
      fix: { label: 'Open reconciliation', href: '/reconcile' },
    };
  }

  /** Spending in the period over $75 (in the company's currency) with no file attached. */
  async receipts(ctx: CheckContext): Promise<CloseCheck> {
    const expenses = await this.rows(
      `SELECT e.id, DATE_FORMAT(e.payment_date, '%Y-%m-%d') AS day,
              e.total_amount * COALESCE(NULLIF(e.exchange_rate, 0), 1) AS amount,
              e.description, e.reference_no, c.display_name AS payee
         FROM EXPENSES_TRANSACTIONS e LEFT JOIN CONTACTS c ON c.id = e.payee_id
        WHERE e.published_at IS NOT NULL AND e.payment_date BETWEEN ? AND ?
          AND e.total_amount * COALESCE(NULLIF(e.exchange_rate, 0), 1) > ?
          AND NOT EXISTS (SELECT 1 FROM DOCUMENT_LINKS d WHERE d.model_ref = 'Expense' AND d.model_id = CAST(e.id AS CHAR))
        ORDER BY e.payment_date, e.id`,
      [ctx.start, ctx.end, RECEIPT_OVER],
    );
    const bank = await this.rows(
      `SELECT c.id, DATE_FORMAT(c.date, '%Y-%m-%d') AS day,
              c.amount * COALESCE(NULLIF(c.exchange_rate, 0), 1) AS amount,
              c.description, c.reference_no, a.name AS account_name, b.name AS bank_name
         FROM CASHFLOW_TRANSACTIONS c
         LEFT JOIN ACCOUNTS a ON a.id = c.credit_account_id
         LEFT JOIN ACCOUNTS b ON b.id = c.cashflow_account_id
        WHERE c.published_at IS NOT NULL AND c.date BETWEEN ? AND ?
          AND c.transaction_type IN ('OtherExpense', 'other_expense')
          AND c.amount * COALESCE(NULLIF(c.exchange_rate, 0), 1) > ?
          AND NOT EXISTS (SELECT 1 FROM DOCUMENT_LINKS d WHERE d.model_ref = 'BankTransaction' AND d.model_id = CAST(c.id AS CHAR))
        ORDER BY c.date, c.id`,
      [ctx.start, ctx.end, RECEIPT_OVER],
    );
    const items: CheckItem[] = [
      ...expenses.map(
        (r): CheckItem => ({
          kind: 'expense',
          id: r.id,
          date: r.day,
          amount: -round2(Number(r.amount)),
          text: r.payee || r.description || r.reference_no || 'Expense',
          detail: 'Expense',
          href: `/expenses/${r.id}/edit`,
          modelRef: 'Expense',
        }),
      ),
      ...bank.map(
        (r): CheckItem => ({
          kind: 'bank_transaction',
          id: r.id,
          date: r.day,
          amount: -round2(Number(r.amount)),
          text: r.description || r.reference_no || 'Bank transaction',
          detail: [r.account_name, r.bank_name].filter(Boolean).join(' · '),
          href: null,
          modelRef: 'BankTransaction',
        }),
      ),
    ].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.id - b.id);
    const count = items.length;
    const over = this.money(RECEIPT_OVER, ctx.currency);
    return {
      id: 'receipts',
      title: `Spending over ${over} has a receipt`,
      status: count ? 'fail' : 'pass',
      count,
      summary: count
        ? `${plural(count, 'expense')} over ${over} from ${ctx.start} to ${ctx.end} ${count === 1 ? 'has' : 'have'} no receipt.`
        : `Every expense over ${over} from ${ctx.start} to ${ctx.end} has a receipt.`,
      items: items.slice(0, MAX_ITEMS),
      fix: null,
    };
  }

  /**
   * The Stripe Clearing account at the end of the month, next to what Stripe's own records say it should hold (money
   * Stripe still has, from the journals B2 plans). The part Stripe doesn't explain must be zero.
   */
  async stripeClearing(ctx: CheckContext): Promise<CloseCheck> {
    const base = {
      id: 'stripe_clearing' as const,
      title: 'Stripe Clearing matches Stripe',
      items: [],
      fix: { label: 'Open Settings → Stripe', href: '/preferences/stripe' },
    };
    const expected = await this.stripeBooks.clearingAt(ctx.end);
    if (!expected)
      return {
        ...base,
        status: 'skip',
        count: 0,
        summary: 'Stripe is not in the books for this month.',
      };
    const inBooks = await this.balance(expected.accountId, ctx.end);
    const off = round2(inBooks - expected.expected);
    const m = (n: number) => this.money(n, ctx.currency);
    return {
      ...base,
      status: Math.abs(off) < CENT ? 'pass' : 'fail',
      count: Math.abs(off) < CENT ? 0 : 1,
      summary:
        Math.abs(off) < CENT
          ? `Stripe Clearing holds ${m(inBooks)}, which is what Stripe still held. Nothing is left over.`
          : `Stripe Clearing holds ${m(inBooks)}, but Stripe only explains ${m(expected.expected)}. ${m(Math.abs(off))} ${off > 0 ? 'too much' : 'too little'} is left in it.`,
    };
  }

  /** The Deferred Revenue account at the end of the month, next to what customers were owed (B4). */
  async revenueRecognition(ctx: CheckContext): Promise<CloseCheck> {
    const base = {
      id: 'revenue_recognition' as const,
      title: 'Revenue recognition is posted',
      items: [],
      fix: { label: 'Open Settings → Stripe', href: '/preferences/stripe' },
    };
    const at = await this.revrec.deferredAt(ctx.month);
    if (!at)
      return {
        ...base,
        status: 'skip',
        count: 0,
        summary: 'Revenue recognition is off.',
      };
    if (at.startMonth && ctx.month < prevMonth(at.startMonth))
      return {
        ...base,
        status: 'skip',
        count: 0,
        summary: 'This month is before the books start.',
      };
    const inBooks = round2(-(await this.balance(at.accountId, ctx.end)));
    const off = round2(inBooks - at.owed);
    const m = (n: number) => this.money(n, ctx.currency);
    return {
      ...base,
      status: Math.abs(off) < CENT ? 'pass' : 'fail',
      count: Math.abs(off) < CENT ? 0 : 1,
      summary:
        Math.abs(off) < CENT
          ? `Deferred Revenue is ${m(inBooks)}, what customers were owed at the end of the month.`
          : `Deferred Revenue is ${m(inBooks)}, but customers were owed ${m(at.owed)}. Run revenue recognition for this month.`,
    };
  }

  /**
   * Balances that look wrong at the end of the month: a bank or cash account below zero, a card account that shows
   * more paid than spent, money owed by customers below zero, money owed to vendors below zero.
   */
  async balances(ctx: CheckContext): Promise<CloseCheck> {
    const list = await this.rows(
      `SELECT a.id, a.name, a.account_type AS type,
              COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) AS bal
         FROM ACCOUNTS a
         JOIN ACCOUNTS_TRANSACTIONS t ON t.account_id = a.id AND t.date <= ? AND ${ACCRUAL}
        WHERE a.account_type IN ('bank', 'cash', 'credit-card', 'accounts-receivable', 'accounts-payable')
        GROUP BY a.id, a.name, a.account_type
        ORDER BY a.id`,
      [ctx.end],
    );
    const m = (n: number) => this.money(n, ctx.currency);
    const items: CheckItem[] = [];
    for (const r of list) {
      const bal = round2(Number(r.bal));
      let why: string | null = null;
      if ((r.type === 'bank' || r.type === 'cash') && bal < -CENT)
        why = `Balance is ${m(bal)}: below zero.`;
      else if (r.type === 'credit-card' && bal > CENT)
        why = `The card shows ${m(bal)} more paid than spent.`;
      else if (r.type === 'accounts-receivable' && bal < -CENT)
        why = `Customers owe ${m(bal)}: below zero.`;
      else if (r.type === 'accounts-payable' && bal > CENT)
        why = `You owe vendors ${m(-bal)}: below zero.`;
      if (why)
        items.push({
          kind: 'account',
          id: r.id,
          amount: bal,
          text: r.name,
          detail: why,
          href: `/financial-reports/general-ledger`,
        });
    }
    return {
      id: 'balances',
      title: 'Balances look right',
      status: items.length ? 'fail' : 'pass',
      count: items.length,
      summary: items.length
        ? `${plural(items.length, 'account')} ${items.length === 1 ? 'has' : 'have'} a balance that looks wrong at the end of the month.`
        : 'No bank, card, customer or vendor balance looks wrong at the end of the month.',
      items,
      fix: null,
    };
  }
}
