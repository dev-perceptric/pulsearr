// PulseARR B4: revenue recognition settings and the monthly deferred revenue journals (lib/posting.ts has the rules).
//
// post() plans one journal for each closed month since the books' start month (and an opening journal when the
// books start after the first invoice), then creates, edits or deletes manual journals so the books match the plan.
// Each journal's fingerprint is kept in pulse_rev_rec_postings, so running it again changes nothing.
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { Account } from '@/modules/Accounts/models/Account.model';
import { CreateManualJournalService } from '@/modules/ManualJournals/commands/CreateManualJournal.service';
import { DeleteManualJournalService } from '@/modules/ManualJournals/commands/DeleteManualJournal.service';
import { EditManualJournal } from '@/modules/ManualJournals/commands/EditManualJournal.service';
import { ManualJournal } from '@/modules/ManualJournals/models/ManualJournal';
import {
  isLocked,
  lockedNote,
  lockedThrough,
} from '@/modules/PulseClose/lib/locked';
import { TransactionsLockingRepository } from '@/modules/TransactionsLocking/TransactionsLockingRepository';
import { toMajor } from '@/modules/PulseStripe/lib/books';
import { mysqlTime } from '@/modules/PulseStripe/lib/rows';
import { RevRecSettings } from '@/modules/PulseStripe/models/PulseStripeSource.model';
import { PulseStripeSourceService } from '@/modules/PulseStripe/services/PulseStripeSource.service';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import {
  PlannedPosting,
  owedAt,
  planPostings,
  postingHash,
  postingLines,
} from '../lib/posting';
import { RevMonthOut } from '../lib/schedule';
import { PulseRevRecBuildService } from './PulseRevRecBuild.service';
import { PulseRevRecReadService } from './PulseRevRecRead.service';

const DEFERRED_ACCOUNT = {
  name: 'Deferred Revenue',
  slug: 'stripe-deferred-revenue',
  accountType: 'other-current-liability',
};
const LIABILITY_TYPES = ['other-current-liability', 'long-term-liability'];

export type RevRecPostResult = {
  created: number;
  updated: number;
  unchanged: number;
  deleted: number;
};

const prevMonth = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  return mm === 1 ? `${y - 1}-12` : `${y}-${String(mm - 1).padStart(2, '0')}`;
};

@Injectable()
export class PulseRevRecPostService {
  private readonly logger = new Logger(PulseRevRecPostService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly sources: PulseStripeSourceService,
    private readonly build: PulseRevRecBuildService,
    private readonly read: PulseRevRecReadService,
    private readonly createJournal: CreateManualJournalService,
    private readonly editJournal: EditManualJournal,
    private readonly deleteJournal: DeleteManualJournalService,
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
    @Inject(ManualJournal.name)
    private readonly journalModel: TenantModelProxy<typeof ManualJournal>,
    private readonly lockingRepo: TransactionsLockingRepository,
  ) {}

  private knex() {
    return this.sources.knex();
  }

  private async deferredAccount(currency: string): Promise<number> {
    const found = await this.accountModel()
      .query()
      .findOne({ slug: DEFERRED_ACCOUNT.slug });
    if (found) return found.id;
    const made = await this.accountModel()
      .query()
      .insertAndFetch({
        ...DEFERRED_ACCOUNT,
        currencyCode: currency.toUpperCase(),
        active: true,
        index: 1,
        predefined: false,
      } as any);
    return made.id;
  }

  private async openingAccount(currency: string): Promise<number> {
    const found = await this.accountModel()
      .query()
      .findOne({ slug: 'opening-balance-equity' });
    if (found) return found.id;
    const made = await this.accountModel()
      .query()
      .insertAndFetch({
        name: 'Opening Balance Equity',
        slug: 'opening-balance-equity',
        accountType: 'equity',
        currencyCode: currency.toUpperCase(),
        active: true,
        index: 1,
        predefined: false,
      } as any);
    return made.id;
  }

  /** The account's balance in the books, credit less debit, in currency units. */
  private async balance(accountId: number): Promise<number> {
    const [rows] = await this.knex().raw(
      'SELECT COALESCE(SUM(credit), 0) - COALESCE(SUM(debit), 0) AS v FROM ACCOUNTS_TRANSACTIONS WHERE account_id = ?',
      [accountId],
    );
    return Math.round(Number((rows as any[])[0]?.v ?? 0) * 100) / 100;
  }

  /** The months the journals cover: from the books' start month to the last closed month. */
  private async range(months: RevMonthOut[], booksFrom: string | null) {
    const now = await this.read.thisMonth();
    const last = prevMonth(now);
    const start = booksFrom ? booksFrom.slice(0, 7) : months[0]?.month;
    return { start: start ?? null, last };
  }

  /**
   * PulseARR B6: what customers are owed at the end of a month (deferred revenue and credit) and the account it should
   * be in. Null when revenue recognition is off. `startMonth` is the books' first month.
   */
  public async deferredAt(month: string): Promise<{
    accountId: number;
    owed: number;
    startMonth: string | null;
  } | null> {
    const source = await this.sources.current();
    const revrec = source?.revrec ?? {};
    if (!source || !revrec.enabled || !revrec.deferredAccountId) return null;
    const months = await this.read.months(source.id);
    const { currency } = await this.build.meta();
    const books = source.books ?? {};
    return {
      accountId: revrec.deferredAccountId,
      owed: toMajor(owedAt(months)(month), currency),
      startMonth: books.from
        ? books.from.slice(0, 7)
        : (months[0]?.month ?? null),
    };
  }

  public async settings() {
    const source = await this.sources.current();
    if (!source) return { connected: false };
    const revrec = source.revrec ?? {};
    const books = source.books ?? {};
    const { currency } = await this.build.meta();
    const account = revrec.deferredAccountId
      ? await this.accountModel().query().findById(revrec.deferredAccountId)
      : null;
    let check: Record<string, unknown> | null = null;
    if (revrec.enabled && account) {
      const months = await this.read.months(source.id);
      const { last } = await this.range(months, books.from ?? null);
      const at = [...months].reverse().find((m) => m.month <= last);
      const owed = at ? at.deferred + at.credit : 0;
      const inBooks = await this.balance(account.id);
      check = {
        month: last,
        owed: toMajor(owed, currency),
        in_books: inBooks,
        matches: Math.abs(inBooks - toMajor(owed, currency)) < 0.005,
      };
    }
    return {
      connected: true,
      enabled: !!revrec.enabled,
      books_enabled: !!books.enabled,
      books_from: books.from ?? null,
      deferred_account_id: account?.id ?? null,
      deferred_account_name: account?.name ?? null,
      built_at: source.revrecBuiltAt,
      posted_at: source.revrecPostedAt,
      error: source.revrecError,
      check,
    };
  }

  /** Save the settings. Turning on needs the Stripe books (B2) on, and picks the deferred revenue account. */
  public async save(input: {
    enabled?: boolean;
    deferredAccountId?: number | null;
  }) {
    const source = await this.sources.current();
    if (!source) throw new BadRequestException('Connect Stripe first.');
    const current: RevRecSettings = source.revrec ?? {};
    const next: RevRecSettings = {
      enabled: input.enabled ?? current.enabled ?? false,
      deferredAccountId:
        input.deferredAccountId === undefined
          ? (current.deferredAccountId ?? null)
          : input.deferredAccountId,
    };
    if (next.enabled && !source.books?.enabled)
      throw new BadRequestException(
        'Turn on "Stripe in your books" first: revenue recognition moves revenue those journals book.',
      );
    if (next.deferredAccountId) {
      const account = await this.accountModel()
        .query()
        .findById(Number(next.deferredAccountId));
      if (!account)
        throw new BadRequestException(
          `Account ${next.deferredAccountId} not found.`,
        );
      if (!LIABILITY_TYPES.includes(String(account.accountType)))
        throw new BadRequestException(
          'Deferred revenue goes to a liability account.',
        );
      next.deferredAccountId = account.id;
    }
    if (next.enabled && !next.deferredAccountId) {
      const { currency } = await this.build.meta();
      next.deferredAccountId = await this.deferredAccount(currency);
    }
    await this.knex().raw(
      'UPDATE PULSE_STRIPE_SOURCES SET revrec = ?, updated_at = ? WHERE id = ?',
      [
        JSON.stringify(next),
        mysqlTime(new Date(this.sources.now()).toISOString()),
        source.id,
      ],
    );
    return this.settings();
  }

  private dto(
    sourceId: number,
    p: PlannedPosting,
    lines: ReturnType<typeof postingLines>,
    currency: string,
  ) {
    const label = new Date(`${p.month}-01T00:00:00Z`).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    return {
      date: p.date as unknown as Date,
      journalNumber:
        p.kind === 'opening'
          ? `RR${sourceId}-OPEN`
          : `RR${sourceId}-${p.month.replace('-', '')}`,
      journalType: 'Revenue recognition',
      reference: `revrec:${p.key}`,
      description:
        p.kind === 'opening'
          ? `Deferred revenue owed to Stripe customers at the end of ${label}, before the books start.`
          : `Revenue recognition for ${label}: deferred revenue ${p.amount > 0 ? 'went up' : 'went down'} by ${toMajor(Math.abs(p.amount), currency)}.`,
      currencyCode: currency.toUpperCase(),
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

  /** Post the journals for the current source. Returns null when revenue recognition or the books are off. */
  public async post(): Promise<RevRecPostResult | null> {
    const source = await this.sources.current();
    if (!source?.revrec?.enabled || !source.books?.enabled) return null;
    const revenue = source.books.accounts?.revenue;
    const deferred = source.revrec.deferredAccountId;
    if (!revenue || !deferred) {
      await this.setRun(
        source.id,
        'Pick the revenue and deferred revenue accounts.',
      );
      return null;
    }
    if (!this.cls.get('userId') && source.connectedBy)
      this.cls.set('userId', source.connectedBy);
    const { currency } = await this.build.meta();
    const opening = await this.openingAccount(currency);
    const months = await this.read.months(source.id);
    const { start, last } = await this.range(months, source.books.from ?? null);
    const planned = start ? planPostings(months, start, last) : [];
    const [existingRows] = await this.knex().raw(
      "SELECT posting_key, manual_journal_id, hash, DATE_FORMAT(date, '%Y-%m-%d') AS date FROM PULSE_REV_REC_POSTINGS WHERE source_id = ?",
      [source.id],
    );
    const existing = new Map(
      (existingRows as any[]).map((r) => [
        r.posting_key as string,
        r as { manual_journal_id: number | null; hash: string; date: string },
      ]),
    );
    // PulseARR B6: journals in locked months are left as they are.
    const lockedTo = await lockedThrough(this.lockingRepo);
    let locked = 0;
    const result: RevRecPostResult = {
      created: 0,
      updated: 0,
      unchanged: 0,
      deleted: 0,
    };
    const errors: string[] = [];
    const accounts = { revenue, deferred, opening };
    for (const p of planned) {
      try {
        const lines = postingLines(p, accounts, (c) => toMajor(c, currency));
        const hash = postingHash(p, lines);
        const before = existing.get(p.key);
        existing.delete(p.key);
        const journal = before?.manual_journal_id
          ? await this.journalModel().query().findById(before.manual_journal_id)
          : null;
        if (before && before.hash === hash && journal) {
          result.unchanged++;
          continue;
        }
        if (isLocked(p.date, lockedTo) || isLocked(before?.date, lockedTo)) {
          locked++;
          continue;
        }
        let journalId = journal?.id ?? null;
        if (journal) {
          await this.editJournal.editJournalEntries(
            journal.id,
            this.dto(source.id, p, lines, currency) as any,
          );
          result.updated++;
        } else {
          const made = await this.createJournal.makeJournalEntries(
            this.dto(source.id, p, lines, currency) as any,
          );
          journalId = made.id;
          result.created++;
        }
        await this.knex().raw(
          `INSERT INTO PULSE_REV_REC_POSTINGS (source_id, posting_key, date, amount, manual_journal_id, hash, posted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE date = VALUES(date), amount = VALUES(amount), manual_journal_id = VALUES(manual_journal_id),
             hash = VALUES(hash), posted_at = VALUES(posted_at)`,
          [
            source.id,
            p.key,
            p.date,
            p.amount,
            journalId,
            hash,
            mysqlTime(new Date(this.sources.now()).toISOString()),
          ],
        );
      } catch (e) {
        errors.push(`${p.key}: ${(e as Error).message}`);
        this.logger.warn(`post ${p.key}: ${(e as Error).message}`);
      }
    }
    // Months that no longer need a journal (nothing changed in them, or the start moved).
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
          'DELETE FROM PULSE_REV_REC_POSTINGS WHERE source_id = ? AND posting_key = ?',
          [source.id, key],
        );
        result.deleted++;
      } catch (e) {
        errors.push(`${key}: ${(e as Error).message}`);
      }
    }
    await this.setRun(
      source.id,
      errors.length
        ? `${errors.length} journal(s) could not be posted. First: ${errors[0]}`
        : locked && lockedTo
          ? lockedNote(locked, lockedTo, 'revenue journal')
          : null,
    );
    return result;
  }

  private async setRun(sourceId: number, error: string | null) {
    await this.knex().raw(
      'UPDATE PULSE_STRIPE_SOURCES SET revrec_posted_at = ?, revrec_error = ? WHERE id = ?',
      [mysqlTime(new Date(this.sources.now()).toISOString()), error, sourceId],
    );
  }
}
