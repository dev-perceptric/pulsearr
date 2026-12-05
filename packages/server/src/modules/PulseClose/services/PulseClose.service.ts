// PulseARR B6: month-end close. Runs the checks, locks the month when every check passes, and opens it again.
//
// The lock is Bigcapital's own transactions locking for everything ("all") up to the last day of the month, so no
// one can add, change or delete anything dated in a closed month.
import { BadRequestException, Injectable } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { dayIn } from '@/modules/PulseStripe/lib/books';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import { TransactionsLockingService } from '@/modules/TransactionsLocking/commands/CommandTransactionsLockingService';
import { TransactionsLockingRepository } from '@/modules/TransactionsLocking/TransactionsLockingRepository';
import { TransactionsLockingGroup } from '@/modules/TransactionsLocking/types/TransactionsLocking.types';
import { CloseCheck, passed } from '../lib/checks';
import { lockedThrough } from '../lib/locked';
import { closePeriod, isMonth, lastDay, monthsBack } from '../lib/period';
import { PulseCloseChecksService } from './PulseCloseChecks.service';

const TABLE = 'PULSE_CLOSE_MONTHS';

/** How many months the close page lists. */
export const MONTHS_LISTED = 12;

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const now = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

/** A day as Bigcapital's lock takes it: noon UTC, so no time zone moves it to the day before. */
const lockDay = (day: string) => `${day}T12:00:00Z`;

interface MonthRow {
  month: string;
  status: 'closed' | 'reopened';
  lock_to_date: string;
  prev_lock_to: string | null;
  closed_at: string;
  closed_by: number | null;
  reopened_at: string | null;
  reopened_by: number | null;
}

@Injectable()
export class PulseCloseService {
  constructor(
    private readonly cls: ClsService,
    private readonly tenancy: TenancyContext,
    private readonly checks: PulseCloseChecksService,
    private readonly locking: TransactionsLockingService,
    private readonly lockingRepo: TransactionsLockingRepository,
  ) {}

  private async rows<T = Record<string, any>>(
    sql: string,
    args: unknown[] = [],
  ) {
    return (await this.checks.knex().raw(sql, args))[0] as T[];
  }

  private async meta() {
    const m = await this.tenancy.getTenantMetadata();
    return {
      currency: String(m?.baseCurrency || 'USD').toUpperCase(),
      timezone: m?.timezone || 'UTC',
    };
  }

  /** Today in the company's time zone. */
  async today(): Promise<string> {
    return dayIn(new Date().toISOString(), (await this.meta()).timezone);
  }

  /** The current lock on all transactions, or null when there is none. */
  async lock(): Promise<{ enabled: boolean; lockToDate: string | null }> {
    const lockToDate = await lockedThrough(this.lockingRepo);
    return { enabled: !!lockToDate, lockToDate };
  }

  private async monthRows(): Promise<Map<string, MonthRow>> {
    const list = await this.rows<MonthRow>(
      `SELECT month, status, DATE_FORMAT(lock_to_date, '%Y-%m-%d') AS lock_to_date,
              DATE_FORMAT(prev_lock_to, '%Y-%m-%d') AS prev_lock_to, closed_at, closed_by, reopened_at, reopened_by
         FROM ${TABLE}`,
    );
    return new Map(list.map((r) => [r.month, r]));
  }

  private async aiBooksOn(): Promise<boolean> {
    try {
      const [r] = await this.rows(
        'SELECT enabled FROM PULSE_AI_BOOKS_SETTINGS ORDER BY id LIMIT 1',
      );
      return !!r?.enabled;
    } catch {
      return false;
    }
  }

  /** The months the page lists, newest first, and the month to close next. */
  async overview() {
    const today = await this.today();
    const lock = await this.lock();
    const rows = await this.monthRows();
    const thisMonth = today.slice(0, 7);
    const months = monthsBack(thisMonth, MONTHS_LISTED).map((month) => {
      const end = lastDay(month);
      const row = rows.get(month);
      return {
        month,
        name: monthName(month),
        end,
        ended: end < today,
        locked: !!lock.lockToDate && lock.lockToDate >= end,
        closedAt: row?.status === 'closed' ? row.closed_at : null,
        reopenedAt: row?.status === 'reopened' ? row.reopened_at : null,
      };
    });
    // The oldest month that has ended and is not locked yet, or else the last month that ended.
    const open = months.filter((m) => m.ended && !m.locked);
    const suggested =
      open[open.length - 1]?.month ??
      months.find((m) => m.ended)?.month ??
      thisMonth;
    return { today, lock, months, suggested };
  }

  /** Runs the checks for a month. */
  async month(month: string) {
    if (!isMonth(month))
      throw new BadRequestException('A month looks like 2026-11.');
    const today = await this.today();
    const lock = await this.lock();
    const { currency } = await this.meta();
    const { start, end } = closePeriod(month, lock.lockToDate);
    const checks = await this.checks.run({
      month,
      start,
      end,
      currency,
      aiBooks: await this.aiBooksOn(),
    });
    const row = (await this.monthRows()).get(month) ?? null;
    const ended = end < today;
    const locked = !!lock.lockToDate && lock.lockToDate >= end;
    const allPass = passed(checks);
    return {
      month,
      name: monthName(month),
      start,
      end,
      today,
      currency,
      ended,
      locked,
      lock,
      checks,
      passed: allPass,
      canLock: ended && !locked && allPass,
      // Only the month the lock stops at can be opened again (opening it would open the months after it too).
      canReopen: locked && lock.lockToDate === end,
      closedAt: row?.status === 'closed' ? row.closed_at : null,
      closedBy: row?.status === 'closed' ? row.closed_by : null,
      reopenedAt: row?.status === 'reopened' ? row.reopened_at : null,
      whyNot: !ended
        ? `${monthName(month)} has not ended yet.`
        : locked
          ? `${monthName(month)} is already locked.`
          : allPass
            ? null
            : 'Fix every check marked in red first.',
    };
  }

  private summary(checks: CloseCheck[]) {
    return JSON.stringify(
      checks.map((c) => ({
        id: c.id,
        status: c.status,
        count: c.count,
        summary: c.summary,
      })),
    );
  }

  /** Locks the month, when every check passes. The checks run again here: what the page showed may be old. */
  async close(month: string) {
    const state = await this.month(month);
    if (!state.canLock)
      throw new BadRequestException(
        state.whyNot || `${state.name} can't be locked.`,
      );
    const prev = state.lock.lockToDate;
    await this.locking.commandTransactionsLocking(
      TransactionsLockingGroup.All,
      {
        module: TransactionsLockingGroup.All,
        lockToDate: lockDay(state.end) as unknown as Date,
        reason: `Closed ${state.name} in PulseARR`,
      },
    );
    const userId = this.cls.get('userId') ?? null;
    await this.rows(
      `INSERT INTO ${TABLE} (month, status, lock_to_date, prev_lock_to, closed_at, closed_by, checks, reopened_at, reopened_by)
       VALUES (?, 'closed', ?, ?, ?, ?, ?, NULL, NULL)
       ON DUPLICATE KEY UPDATE status = 'closed', lock_to_date = VALUES(lock_to_date), prev_lock_to = VALUES(prev_lock_to),
         closed_at = VALUES(closed_at), closed_by = VALUES(closed_by), checks = VALUES(checks), reopened_at = NULL, reopened_by = NULL`,
      [month, state.end, prev, now(), userId, this.summary(state.checks)],
    );
    return this.month(month);
  }

  /** Opens the month again: the lock goes back to where it was before the month was closed. */
  async reopen(month: string) {
    const state = await this.month(month);
    if (!state.canReopen)
      throw new BadRequestException(
        state.locked
          ? `Only the last locked month can be opened again. The books are locked to ${state.lock.lockToDate}.`
          : `${state.name} is not locked.`,
      );
    const row = (await this.monthRows()).get(month);
    const prev = row?.status === 'closed' ? row.prev_lock_to : null;
    const reason = `Opened ${state.name} again in PulseARR`;
    if (prev)
      await this.locking.commandTransactionsLocking(
        TransactionsLockingGroup.All,
        {
          module: TransactionsLockingGroup.All,
          lockToDate: lockDay(prev) as unknown as Date,
          reason,
        },
      );
    else
      await this.locking.cancelTransactionLocking(
        TransactionsLockingGroup.All,
        {
          reason,
        },
      );
    const userId = this.cls.get('userId') ?? null;
    if (row)
      await this.rows(
        `UPDATE ${TABLE} SET status = 'reopened', reopened_at = ?, reopened_by = ? WHERE month = ?`,
        [now(), userId, month],
      );
    else
      await this.rows(
        `INSERT INTO ${TABLE} (month, status, lock_to_date, prev_lock_to, closed_at, closed_by, reopened_at, reopened_by)
         VALUES (?, 'reopened', ?, NULL, ?, NULL, ?, ?)`,
        [month, state.end, now(), now(), userId],
      );
    return this.month(month);
  }
}
