// PulseARR B2: Stripe activity into the books (lib/books.ts has the rules).
//
// run() books every balance transaction since the books' start day: one manual journal per day of activity and
// one per payout, through the Stripe Clearing account. It plans all journals from the stored balance transactions
// and compares each with the fingerprint stored in pulse_stripe_bookings: a new one is created, a changed one is
// edited, an unchanged one is left alone (so running it again changes nothing). Then it matches each booked
// payout to its deposit in the bank feed when exactly one deposit fits (same amount, near the arrival day).
//
// Journals are normal published manual journals (reference "stripe:..."), so they show in every report, can be
// matched in Banking, and survive a disconnect: they are the company's books.
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { Account } from '@/modules/Accounts/models/Account.model';
import { StripeClearingAccount } from '@/modules/Accounts/Accounts.constants';
import { MatchBankTransactions } from '@/modules/BankingMatching/commands/MatchTransactions';
import { UncategorizedBankTransaction } from '@/modules/BankingTransactions/models/UncategorizedBankTransaction';
import { CreateManualJournalService } from '@/modules/ManualJournals/commands/CreateManualJournal.service';
import { DeleteManualJournalService } from '@/modules/ManualJournals/commands/DeleteManualJournal.service';
import { EditManualJournal } from '@/modules/ManualJournals/commands/EditManualJournal.service';
import { ManualJournal } from '@/modules/ManualJournals/models/ManualJournal';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import {
  isLocked,
  lockedNote,
  lockedThrough,
} from '@/modules/PulseClose/lib/locked';
import { TransactionsLockingRepository } from '@/modules/TransactionsLocking/TransactionsLockingRepository';
import {
  BOOK_ROLES,
  BookBt,
  BookRole,
  PlannedJournal,
  describeCounts,
  journalHash,
  journalLines,
  planJournals,
  roleOf,
  toMajor,
} from '../lib/books';
import { StripeError } from '../lib/client';
import { mysqlTime } from '../lib/rows';
import {
  BooksSettings,
  PulseStripeSource,
} from '../models/PulseStripeSource.model';
import { PulseStripeSourceService } from './PulseStripeSource.service';
import { PulseStripeStoreService } from './PulseStripeStore.service';

type Accounts = Partial<Record<BookRole, number>>;

/** The accounts PulseARR makes when the company hasn't picked one. */
const DEFAULT_ACCOUNTS: Partial<
  Record<BookRole, { name: string; slug: string; accountType: string }>
> = {
  revenue: {
    name: 'Stripe Sales',
    slug: 'stripe-sales',
    accountType: 'income',
  },
  refunds: {
    name: 'Stripe Refunds',
    slug: 'stripe-refunds',
    accountType: 'income',
  },
  disputes: {
    name: 'Stripe Disputes',
    slug: 'stripe-disputes',
    accountType: 'income',
  },
  fees: { name: 'Stripe Fees', slug: 'stripe-fees', accountType: 'expense' },
  other: {
    name: 'Stripe Adjustments',
    slug: 'stripe-adjustments',
    accountType: 'other-expense',
  },
};

/** Days around a payout's arrival day in which its bank deposit may show up. */
const MATCH_DAYS_BEFORE = 3;
const MATCH_DAYS_AFTER = 5;

/** Days of balance transactions read again before each booking. */
const REFRESH_DAYS = 3;

export type BooksRunResult = {
  created: number;
  updated: number;
  unchanged: number;
  deleted: number;
  matched: number;
};

@Injectable()
export class PulseStripeBooksService {
  private readonly logger = new Logger(PulseStripeBooksService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly sources: PulseStripeSourceService,
    private readonly store: PulseStripeStoreService,
    private readonly tenancy: TenancyContext,
    private readonly createJournal: CreateManualJournalService,
    private readonly editJournal: EditManualJournal,
    private readonly deleteJournal: DeleteManualJournalService,
    private readonly matchBank: MatchBankTransactions,
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
    @Inject(ManualJournal.name)
    private readonly journalModel: TenantModelProxy<typeof ManualJournal>,
    @Inject(UncategorizedBankTransaction.name)
    private readonly bankTxModel: TenantModelProxy<
      typeof UncategorizedBankTransaction
    >,
    private readonly lockingRepo: TransactionsLockingRepository,
  ) {}

  private knex() {
    return this.sources.knex();
  }

  private async meta() {
    const m = await this.tenancy.getTenantMetadata();
    return {
      baseCurrency: String(m?.baseCurrency || 'USD').toLowerCase(),
      timezone: m?.timezone || 'UTC',
    };
  }

  /** The source's currency problem, if its balance isn't in the books' currency. */
  private async currencyProblem(
    source: PulseStripeSource,
  ): Promise<string | null> {
    const { baseCurrency } = await this.meta();
    const [rows] = await this.knex().raw(
      'SELECT DISTINCT currency FROM PULSE_STRIPE_BALANCE_TRANSACTIONS WHERE source_id = ?',
      [source.id],
    );
    const other = (rows as { currency: string | null }[])
      .map((r) => (r.currency || '').toLowerCase())
      .filter((c) => c && c !== baseCurrency);
    if (!other.length) return null;
    return `Your Stripe balance is in ${other.map((c) => c.toUpperCase()).join(', ')} and the books are in ${baseCurrency.toUpperCase()}. Booking a Stripe balance in another currency isn't ready yet.`;
  }

  // ---------- settings ----------

  /** Find or make the account for a role, in the books' currency. */
  private async defaultAccount(
    role: BookRole,
    baseCurrency: string,
  ): Promise<number | null> {
    const currencyCode = baseCurrency.toUpperCase();
    if (role === 'clearing') {
      const found = await this.accountModel()
        .query()
        .findOne({ slug: StripeClearingAccount.slug });
      if (found) return found.id;
      const made = await this.accountModel()
        .query()
        .insertAndFetch({ ...StripeClearingAccount, currencyCode } as any);
      return made.id;
    }
    if (role === 'payout') {
      const bank = await this.accountModel()
        .query()
        .findOne({ slug: 'bank-account' });
      return bank?.id ?? null;
    }
    const spec = DEFAULT_ACCOUNTS[role]!;
    const found = await this.accountModel()
      .query()
      .findOne({ slug: spec.slug });
    if (found) return found.id;
    const made = await this.accountModel()
      .query()
      .insertAndFetch({
        ...spec,
        currencyCode,
        active: true,
        index: 1,
        predefined: false,
      } as any);
    return made.id;
  }

  private async withDefaults(
    books: BooksSettings,
  ): Promise<Required<BooksSettings>> {
    const { baseCurrency } = await this.meta();
    const accounts: Accounts = { ...(books.accounts ?? {}) };
    for (const role of BOOK_ROLES) {
      if (accounts[role]) continue;
      const id = await this.defaultAccount(role, baseCurrency);
      if (id) accounts[role] = id;
    }
    return { enabled: !!books.enabled, from: books.from ?? null, accounts };
  }

  /**
   * PulseARR B6: what the Stripe Clearing account should hold at the end of a day, from Stripe's own records (the
   * journals this service plans, up to that day). Null when the Stripe books are off or start after the day.
   */
  public async clearingAt(
    day: string,
  ): Promise<{ accountId: number; expected: number; currency: string } | null> {
    const source = await this.sources.current();
    const books = source?.books;
    if (!source || !books?.enabled) return null;
    if (books.from && books.from > day) return null;
    const accountId =
      books.accounts?.clearing ??
      (
        await this.accountModel()
          .query()
          .findOne({ slug: StripeClearingAccount.slug })
      )?.id;
    if (!accountId) return null;
    const { timezone, baseCurrency } = await this.meta();
    const planned = planJournals(
      await this.balanceTransactions(source.id, books.from ?? null),
      timezone,
    );
    const minor = planned
      .filter((j) => j.date <= day && j.currency === baseCurrency)
      .reduce((t, j) => t + (j.sums.clearing ?? 0), 0);
    return {
      accountId,
      expected: toMajor(minor, baseCurrency),
      currency: baseCurrency,
    };
  }

  public async settings() {
    const source = await this.sources.current();
    if (!source) return { connected: false };
    const books = source.books ?? {};
    const accountIds = Object.values(books.accounts ?? {}).filter(
      (x): x is number => !!x,
    );
    const accounts = accountIds.length
      ? await this.accountModel()
          .query()
          .whereIn('id', accountIds)
          .select('id', 'name', 'code', 'accountType')
      : [];
    return {
      connected: true,
      enabled: !!books.enabled,
      from: books.from ?? null,
      accounts: books.accounts ?? {},
      account_names: Object.fromEntries(
        accounts.map((a: any) => [a.id, a.name]),
      ),
      run_at: source.booksRunAt,
      error: source.booksError,
      problem: await this.currencyProblem(source),
      check: books.enabled ? await this.reconcile(source) : null,
    };
  }

  /** Save the books settings. Turning them on fills in any account not picked. */
  public async save(input: {
    enabled?: boolean;
    from?: string | null;
    accounts?: Accounts;
  }) {
    const source = await this.sources.current();
    if (!source) throw new BadRequestException('Connect Stripe first.');
    const current = source.books ?? {};
    const accounts: Accounts = { ...(current.accounts ?? {}) };
    for (const [role, id] of Object.entries(input.accounts ?? {})) {
      if (!BOOK_ROLES.includes(role as BookRole)) continue;
      if (id == null) {
        delete accounts[role as BookRole];
        continue;
      }
      const account = await this.accountModel().query().findById(Number(id));
      if (!account) throw new BadRequestException(`Account ${id} not found.`);
      if (
        role === 'payout' &&
        !['bank', 'cash'].includes(String(account.accountType))
      )
        throw new BadRequestException('Payouts go to a bank or cash account.');
      accounts[role as BookRole] = account.id;
    }
    let next: BooksSettings = {
      enabled: input.enabled ?? current.enabled ?? false,
      from: input.from === undefined ? (current.from ?? null) : input.from,
      accounts,
    };
    if (next.enabled) next = await this.withDefaults(next);
    await this.knex().raw(
      'UPDATE PULSE_STRIPE_SOURCES SET books = ?, updated_at = ? WHERE id = ?',
      [
        JSON.stringify(next),
        mysqlTime(new Date(this.sources.now()).toISOString()),
        source.id,
      ],
    );
    return this.settings();
  }

  // ---------- booking ----------

  /** The balance transactions to book, oldest first, with each payout's arrival date. */
  private async balanceTransactions(
    sourceId: number,
    from: string | null,
  ): Promise<BookBt[]> {
    const [rows] = await this.knex().raw(
      `SELECT b.id, b.type, b.reporting_category, b.amount, b.fee, b.net, b.currency, b.source_id_ref,
              DATE_FORMAT(b.created, '%Y-%m-%d %H:%i:%s') AS created_utc,
              DATE_FORMAT(p.arrival_date, '%Y-%m-%d %H:%i:%s') AS arrival_utc
         FROM PULSE_STRIPE_BALANCE_TRANSACTIONS b
         LEFT JOIN PULSE_STRIPE_PAYOUTS p ON p.source_id = b.source_id AND p.id = b.source_id_ref
        WHERE b.source_id = ? AND b.created IS NOT NULL ${from ? 'AND b.created >= ?' : ''}
        ORDER BY b.created, b.id`,
      from ? [sourceId, `${from} 00:00:00`] : [sourceId],
    );
    return (rows as any[]).map((r) => ({
      id: r.id,
      type: r.type,
      reportingCategory: r.reporting_category,
      amount: Number(r.amount) || 0,
      fee: Number(r.fee) || 0,
      net: Number(r.net) || 0,
      currency: String(r.currency || 'usd'),
      created: r.created_utc,
      arrivalDate: r.arrival_utc,
      sourceRef: r.source_id_ref,
    }));
  }

  private dto(
    source: PulseStripeSource,
    j: PlannedJournal,
    lines: ReturnType<typeof journalLines>,
  ) {
    const day = j.date.replace(/-/g, '');
    const payout = j.payoutId ?? j.btIds[0];
    const what =
      j.kind !== 'payout'
        ? `Stripe activity on ${j.date}`
        : j.payoutReturn
          ? `Stripe payout ${payout} returned`
          : `Stripe payout ${payout}`;
    const number =
      j.kind !== 'payout'
        ? `ST${source.id}-${day}-${j.currency.toUpperCase()}`
        : `ST${source.id}-${j.payoutReturn ? 'POR' : 'PO'}-${payout}`;
    return {
      date: j.date as unknown as Date,
      journalNumber: number,
      journalType: 'Stripe',
      reference: `stripe:${j.key}`.slice(0, 255),
      description: `${what}: ${describeCounts(j.counts)}.`,
      currencyCode: j.currency.toUpperCase(),
      publish: true,
      entries: lines.map((l, index) => ({
        index: index + 1,
        accountId: l.accountId,
        debit: l.debit || 0,
        credit: l.credit || 0,
        note: l.note,
      })),
    };
  }

  /** Book the current source. Returns null when booking is off. */
  public async run(): Promise<BooksRunResult | null> {
    const source = await this.sources.current();
    if (!source?.books?.enabled) return null;
    const problem = await this.currencyProblem(source);
    if (problem) {
      await this.setRun(source.id, problem);
      return null;
    }
    // Manual journals need a user: the person who connected Stripe.
    if (!this.cls.get('userId') && source.connectedBy)
      this.cls.set('userId', source.connectedBy);
    await this.refreshBalance(source);
    const books = await this.withDefaults(source.books);
    const { timezone } = await this.meta();
    const planned = planJournals(
      await this.balanceTransactions(source.id, books.from),
      timezone,
    );
    const [existingRows] = await this.knex().raw(
      "SELECT booking_key, manual_journal_id, hash, DATE_FORMAT(date, '%Y-%m-%d') AS date FROM PULSE_STRIPE_BOOKINGS WHERE source_id = ?",
      [source.id],
    );
    const existing = new Map(
      (existingRows as any[]).map((r) => [
        r.booking_key as string,
        r as { manual_journal_id: number | null; hash: string; date: string },
      ]),
    );
    // PulseARR B6: journals in locked months are left as they are.
    const lockedTo = await lockedThrough(this.lockingRepo);
    let locked = 0;
    const result: BooksRunResult = {
      created: 0,
      updated: 0,
      unchanged: 0,
      deleted: 0,
      matched: 0,
    };
    const errors: string[] = [];

    for (const j of planned) {
      try {
        const lines = journalLines(j, books.accounts);
        const hash = journalHash(j, lines);
        const before = existing.get(j.key);
        existing.delete(j.key);
        const journal = before?.manual_journal_id
          ? await this.journalModel().query().findById(before.manual_journal_id)
          : null;
        if (before && before.hash === hash && (journal || !lines.length)) {
          result.unchanged++;
          continue;
        }
        if (isLocked(j.date, lockedTo) || isLocked(before?.date, lockedTo)) {
          locked++;
          continue;
        }
        let journalId: number | null = journal?.id ?? null;
        if (!lines.length) {
          if (journal) await this.deleteJournal.deleteManualJournal(journal.id);
          journalId = null;
          result.deleted++;
        } else if (journal) {
          await this.editJournal.editJournalEntries(
            journal.id,
            this.dto(source, j, lines) as any,
          );
          result.updated++;
        } else {
          const made = await this.createJournal.makeJournalEntries(
            this.dto(source, j, lines) as any,
          );
          journalId = made.id;
          result.created++;
        }
        await this.knex().raw(
          `INSERT INTO PULSE_STRIPE_BOOKINGS (source_id, booking_key, kind, date, currency, manual_journal_id, hash, payout_id, booked_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE manual_journal_id = VALUES(manual_journal_id), hash = VALUES(hash), date = VALUES(date), payout_id = VALUES(payout_id), booked_at = VALUES(booked_at)`,
          [
            source.id,
            j.key,
            j.kind,
            j.date,
            j.currency,
            journalId,
            hash,
            j.payoutId ?? null,
            mysqlTime(new Date(this.sources.now()).toISOString()),
          ],
        );
      } catch (e) {
        errors.push(`${j.key}: ${(e as Error).message}`);
        this.logger.warn(`book ${j.key}: ${(e as Error).message}`);
      }
    }
    // Bookings whose Stripe rows are gone (the start day moved later): remove their journals.
    for (const [key, row] of existing) {
      if (isLocked(row.date, lockedTo)) {
        locked++;
        continue;
      }
      try {
        if (
          row.manual_journal_id &&
          (await this.journalModel().query().findById(row.manual_journal_id))
        )
          await this.deleteJournal.deleteManualJournal(row.manual_journal_id);
        await this.knex().raw(
          'DELETE FROM PULSE_STRIPE_BOOKINGS WHERE source_id = ? AND booking_key = ?',
          [source.id, key],
        );
        result.deleted++;
      } catch (e) {
        errors.push(`${key}: ${(e as Error).message}`);
      }
    }
    result.matched = await this.matchPayouts(source, books.accounts.payout!);
    await this.setRun(
      source.id,
      errors.length
        ? `${errors.length} journal(s) could not be booked. First: ${errors[0]}`
        : locked && lockedTo
          ? lockedNote(locked, lockedTo, 'Stripe journal')
          : null,
    );
    return result;
  }

  /**
   * Read balance transactions from the last few days again. Events bring charges, refunds, disputes and payouts;
   * this also brings what has no event of its own (Stripe's monthly fees, adjustments, top-ups).
   */
  private async refreshBalance(source: PulseStripeSource) {
    const [rows] = await this.knex().raw(
      "SELECT DATE_FORMAT(MAX(created), '%Y-%m-%dT%H:%i:%sZ') AS last FROM PULSE_STRIPE_BALANCE_TRANSACTIONS WHERE source_id = ?",
      [source.id],
    );
    const last = (rows as any[])[0]?.last;
    if (!last) return; // nothing imported yet: the history import brings it
    const since = Math.floor(Date.parse(last) / 1000) - REFRESH_DAYS * 86_400;
    try {
      const stripe = this.sources.client(source);
      const bts = await stripe.listAll(
        '/v1/balance_transactions',
        { created: { gte: since } },
        100_000,
      );
      if (bts.length)
        await this.store.balanceTransactions(
          { sourceId: source.id, stripe },
          bts,
          new Date(this.sources.now()).toISOString(),
        );
    } catch (e) {
      this.logger.warn(`refresh balance transactions: ${(e as Error).message}`);
    }
  }

  private async setRun(sourceId: number, error: string | null) {
    await this.knex().raw(
      'UPDATE PULSE_STRIPE_SOURCES SET books_run_at = ?, books_error = ? WHERE id = ?',
      [
        mysqlTime(new Date(this.sources.now()).toISOString()),
        error ? error.slice(0, 2000) : null,
        sourceId,
      ],
    );
  }

  /** Match booked payouts to bank deposits: same account and amount, near the arrival day, only one candidate. */
  private async matchPayouts(
    source: PulseStripeSource,
    bankAccountId: number,
  ): Promise<number> {
    const [rows] = await this.knex().raw(
      `SELECT k.manual_journal_id, DATE_FORMAT(k.date, '%Y-%m-%d') AS day, j.amount
         FROM PULSE_STRIPE_BOOKINGS k
         JOIN MANUAL_JOURNALS j ON j.id = k.manual_journal_id
        WHERE k.source_id = ? AND k.kind = 'payout' AND k.manual_journal_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM MATCHED_BANK_TRANSACTIONS m WHERE m.reference_type = 'ManualJournal' AND m.reference_id = k.manual_journal_id)`,
      [source.id],
    );
    let matched = 0;
    for (const r of rows as any[]) {
      // A payout journal debits the bank for money in (a payout) or credits it (a failed payout coming back).
      const entries = await this.knex()('manual_journals_entries').where({
        manual_journal_id: r.manual_journal_id,
        account_id: bankAccountId,
      });
      const bankMinor = entries.reduce(
        (s: number, e: any) =>
          s +
          Math.round((Number(e.debit) || 0) * 1000) -
          Math.round((Number(e.credit) || 0) * 1000),
        0,
      );
      if (bankMinor <= 0) continue; // only money in: a deposit in the bank feed
      const amount = bankMinor / 1000;
      const day = new Date(`${r.day}T00:00:00Z`);
      const fromDay = new Date(day.getTime() - MATCH_DAYS_BEFORE * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const toDay = new Date(day.getTime() + MATCH_DAYS_AFTER * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const candidates = await this.bankTxModel()
        .query()
        .where('accountId', bankAccountId)
        .where('amount', amount)
        .where('categorized', false)
        .whereNull('excludedAt')
        .whereBetween('date', [fromDay, toDay])
        .whereNotExists(
          UncategorizedBankTransaction.relatedQuery('matchedBankTransactions'),
        );
      if (candidates.length !== 1) continue;
      try {
        await this.matchBank.matchTransaction(candidates[0].id, {
          referenceType: 'ManualJournal',
          referenceId: r.manual_journal_id,
        } as any);
        matched++;
      } catch (e) {
        this.logger.warn(
          `match payout journal ${r.manual_journal_id}: ${(e as Error).message}`,
        );
      }
    }
    return matched;
  }

  // ---------- the check ----------

  /**
   * Stripe's numbers next to the books' numbers since the start day, per kind of activity, in the balance currency.
   * Stripe's side is the stored balance transactions; the books' side is the booked journals' lines on each account.
   * `balance` also compares every balance transaction ever imported with Stripe's live balance, when the key may read it.
   */
  public async reconcile(source: PulseStripeSource) {
    const books = source.books ?? {};
    const bts = await this.balanceTransactions(source.id, books.from ?? null);
    const currency = (
      bts[0]?.currency ?? (await this.meta()).baseCurrency
    ).toLowerCase();
    const stripe: Record<string, number> = {
      revenue: 0,
      refunds: 0,
      disputes: 0,
      other: 0,
      fees: 0,
      payout: 0,
      clearing: 0,
    };
    for (const bt of bts) {
      const role = roleOf(bt);
      stripe[role] += -bt.amount;
      stripe.fees += bt.fee;
      stripe.clearing += bt.net;
    }
    const accounts = books.accounts ?? {};
    const [lineRows] = await this.knex().raw(
      `SELECT e.account_id, SUM(e.debit) AS debit, SUM(e.credit) AS credit
         FROM PULSE_STRIPE_BOOKINGS k
         JOIN MANUAL_JOURNALS_ENTRIES e ON e.manual_journal_id = k.manual_journal_id
        WHERE k.source_id = ?
        GROUP BY e.account_id`,
      [source.id],
    );
    const byAccount = new Map(
      (lineRows as any[]).map((r) => [
        Number(r.account_id),
        Math.round((Number(r.debit) - Number(r.credit)) * 1000) / 1000,
      ]),
    );
    // Roles that share an account are compared together.
    const rows: {
      role: string;
      stripe: number;
      books: number;
      matches: boolean;
    }[] = [];
    const seen = new Set<number>();
    for (const role of [
      'revenue',
      'refunds',
      'disputes',
      'other',
      'fees',
      'payout',
      'clearing',
    ] as BookRole[]) {
      const id = accounts[role];
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const sharing = (Object.keys(accounts) as BookRole[]).filter(
        (r) => accounts[r] === id,
      );
      const s = toMajor(
        sharing.reduce((t, r) => t + (stripe[r] ?? 0), 0),
        currency,
      );
      const b = byAccount.get(id) ?? 0;
      rows.push({
        role: sharing.join('+'),
        stripe: s,
        books: b,
        matches: Math.abs(s - b) < 0.0005,
      });
    }
    let balance: { stripe: number | null; imported: number } | null = null;
    const [allRows] = await this.knex().raw(
      'SELECT SUM(net) AS net FROM PULSE_STRIPE_BALANCE_TRANSACTIONS WHERE source_id = ? AND LOWER(currency) = ?',
      [source.id, currency],
    );
    const imported = toMajor(Number((allRows as any[])[0]?.net) || 0, currency);
    try {
      const live = await this.sources.client(source).get<{
        available?: { amount: number; currency: string }[];
        pending?: { amount: number; currency: string }[];
      }>('/v1/balance');
      const sum = [...(live.available ?? []), ...(live.pending ?? [])]
        .filter((x) => x.currency === currency)
        .reduce((t, x) => t + x.amount, 0);
      balance = { stripe: toMajor(sum, currency), imported };
    } catch (e) {
      if (!(e instanceof StripeError))
        this.logger.debug(`balance: ${(e as Error).message}`);
      balance = { stripe: null, imported };
    }
    return {
      currency,
      rows,
      matches: rows.every((r) => r.matches),
      balance: {
        ...balance,
        matches:
          balance.stripe == null
            ? null
            : Math.abs(balance.stripe - balance.imported) < 0.0005,
      },
    };
  }
}
