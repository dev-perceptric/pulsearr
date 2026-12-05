// PulseARR B5: what AI bookkeeping keeps in the company's database, and the bank lines and accounts it reads.
//
// The app's knex writes names in camel case and turns them into upper snake case (PULSE_AI_SUGGESTIONS.LINE_KEY),
// and rows come back in camel case.
import { Inject, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import * as moment from 'moment';
import { Account } from '@/modules/Accounts/models/Account.model';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { BookAccount, Direction } from '../lib/accounts';
import { LabelLine, PastLabel, groupPastLabels } from '../lib/prompt';
import { SuggestionStatus } from '../PulseAiBooks.constants';

export interface AiBooksSettings {
  enabled: boolean;
  autoLabel: boolean;
  threshold: number;
  updatedBy: number | null;
  lastRunAt: string | null;
  lastError: string | null;
}

/** A bank line waiting to be labeled, with what is known about earlier tries. */
export interface PendingLine extends LabelLine {
  referenceNo: string | null;
  currencyCode: string | null;
  attempts: number;
}

export interface SuggestionRow {
  uncategorizedTransactionId: number;
  bankAccountId: number;
  lineKey: string;
  direction: Direction;
  accountId: number | null;
  transactionType: string | null;
  vendor: string;
  confidence: number;
  modelConfidence: number;
  note: string | null;
  status: string;
  model: string | null;
  cashflowTransactionId: number | null;
  finalAccountId: number | null;
  attempts: number;
  error: string | null;
  decidedAt: string | null;
  decidedBy: number | null;
}

const DEFAULTS: AiBooksSettings = {
  enabled: false,
  autoLabel: true,
  threshold: 0.9,
  updatedBy: null,
  lastRunAt: null,
  lastError: null,
};

/** Past labels kept in the prompt: the kinds of line labeled most often. */
const MAX_PAST_LABELS = 400;

export const now = () => moment.utc().format('YYYY-MM-DD HH:mm:ss.SSS');

export const day = (v: unknown): string =>
  v instanceof Date ? moment(v).format('YYYY-MM-DD') : String(v).slice(0, 10);

const time = (v: unknown): string | null =>
  v == null
    ? null
    : v instanceof Date
      ? v.toISOString()
      : moment.utc(String(v)).toISOString();

const cut = (s: string | null | undefined, max: number) =>
  s == null ? null : String(s).slice(0, max);

/** Statuses of lines PulseARR or the user has labeled. */
export const LABELED = [
  SuggestionStatus.Auto,
  SuggestionStatus.Accepted,
  SuggestionStatus.Corrected,
];
/** Statuses of lines in the review list. */
export const WAITING = [SuggestionStatus.Review, SuggestionStatus.Undone];

@Injectable()
export class PulseAiBooksStoreService {
  constructor(
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
  ) {}

  knex(): Knex {
    return this.accountModel().knex();
  }

  async settings(): Promise<AiBooksSettings> {
    const row = await this.knex()('pulseAiBooksSettings').orderBy('id').first();
    if (!row) return { ...DEFAULTS };
    return {
      enabled: !!row.enabled,
      autoLabel: !!row.autoLabel,
      threshold: Number(row.threshold),
      updatedBy: row.updatedBy ?? null,
      lastRunAt: time(row.lastRunAt),
      lastError: row.lastError ?? null,
    };
  }

  async saveSettings(patch: {
    enabled?: boolean;
    autoLabel?: boolean;
    threshold?: number;
    updatedBy?: number | null;
  }): Promise<AiBooksSettings> {
    const values: Record<string, unknown> = { updatedAt: now() };
    if (patch.enabled !== undefined) values.enabled = patch.enabled;
    if (patch.autoLabel !== undefined) values.autoLabel = patch.autoLabel;
    if (patch.threshold !== undefined) values.threshold = patch.threshold;
    if (patch.updatedBy !== undefined) values.updatedBy = patch.updatedBy;
    await this.writeSettings(values);
    return this.settings();
  }

  async noteRun(error: string | null) {
    await this.writeSettings({ lastRunAt: now(), lastError: cut(error, 500) });
  }

  private async writeSettings(values: Record<string, unknown>) {
    const row = await this.knex()('pulseAiBooksSettings').orderBy('id').first();
    if (row)
      await this.knex()('pulseAiBooksSettings')
        .where('id', row.id)
        .update(values);
    else await this.knex()('pulseAiBooksSettings').insert(values);
  }

  /** Accounts a line could be labeled to (active ones; lib/accounts.ts picks the types). */
  async accounts(): Promise<BookAccount[]> {
    const rows = await this.knex()('accounts')
      .select('id', 'code', 'name', 'accountType', 'description')
      .where('active', true);
    return rows.map((r) => ({
      id: r.id,
      code: r.code ?? null,
      name: r.name,
      type: r.accountType,
      description: r.description ?? null,
    }));
  }

  /**
   * Lines to label: not labeled, not excluded, not pending, not picked up by a bank rule, not matched to a
   * transaction, and not seen yet (or Claude could not be asked, fewer than three times).
   */
  async pendingLines(limit: number): Promise<PendingLine[]> {
    const k = this.knex();
    const rows = await k('uncategorizedCashflowTransactions as u')
      .leftJoin(
        'pulseAiSuggestions as s',
        's.uncategorizedTransactionId',
        'u.id',
      )
      .select(
        'u.id',
        'u.accountId',
        'u.date',
        'u.amount',
        'u.payee',
        'u.description',
        'u.referenceNo',
        'u.currencyCode',
        's.attempts',
      )
      .where('u.categorized', false)
      .whereNull('u.excludedAt')
      .whereNull('u.recognizedTransactionId')
      .where((q) => q.where('u.pending', false).orWhereNull('u.pending'))
      .whereNotExists(
        k('matchedBankTransactions as m')
          .select(k.raw('1'))
          .whereRaw('?? = ??', ['m.uncategorizedTransactionId', 'u.id']),
      )
      .where((q) =>
        q
          .whereNull('s.uncategorizedTransactionId')
          .orWhere((q2) =>
            q2
              .where('s.status', SuggestionStatus.Failed)
              .where('s.attempts', '<', 3),
          ),
      )
      .orderBy([{ column: 'u.date' }, { column: 'u.id' }])
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      bankAccountId: r.accountId,
      date: day(r.date),
      amount: Number(r.amount),
      payee: r.payee ?? null,
      description: r.description ?? null,
      referenceNo: r.referenceNo ?? null,
      currencyCode: r.currencyCode ?? null,
      attempts: Number(r.attempts ?? 0),
    }));
  }

  /**
   * How the company has labeled bank lines: each kind of line (direction and line key) and account, how many times,
   * with the text and amount of the latest one.
   */
  async pastLabels(): Promise<PastLabel[]> {
    const rows = await this.knex()('uncategorizedCashflowTransactions as u')
      .join('cashflowTransactions as c', 'c.id', 'u.categorizeRefId')
      .select('u.description', 'u.payee', 'u.amount', 'c.creditAccountId')
      .where('u.categorized', true)
      .where('u.categorizeRefType', 'CashflowTransaction')
      .orderBy([
        { column: 'u.date', order: 'desc' },
        { column: 'u.id', order: 'desc' },
      ])
      .limit(5000);
    return groupPastLabels(
      rows.map((r) => ({
        text: String(r.description || r.payee || ''),
        amount: Number(r.amount),
        accountId: r.creditAccountId,
      })),
      MAX_PAST_LABELS,
    );
  }

  /** The bank transaction a labeled line became. */
  async cashflowIdOf(lineId: number): Promise<number | null> {
    const r = await this.knex()('uncategorizedCashflowTransactions')
      .select('categorizeRefId', 'categorizeRefType')
      .where('id', lineId)
      .first();
    return r?.categorizeRefType === 'CashflowTransaction'
      ? (r.categorizeRefId ?? null)
      : null;
  }

  /** A bank line, as labeling and undoing need it. */
  async line(lineId: number) {
    const r = await this.knex()('uncategorizedCashflowTransactions')
      .where('id', lineId)
      .first();
    if (!r) return null;
    return {
      id: r.id as number,
      bankAccountId: r.accountId as number,
      date: day(r.date),
      amount: Number(r.amount),
      payee: (r.payee ?? null) as string | null,
      description: (r.description ?? null) as string | null,
      referenceNo: (r.referenceNo ?? null) as string | null,
      currencyCode: (r.currencyCode ?? null) as string | null,
      categorized: !!r.categorized,
      excluded: !!r.excludedAt,
      recognized: !!r.recognizedTransactionId,
    };
  }

  async suggestion(id: number, trx?: Knex): Promise<SuggestionRow | null> {
    const row = await (trx ?? this.knex())('pulseAiSuggestions')
      .where('uncategorizedTransactionId', id)
      .first();
    return row ? this.readRow(row) : null;
  }

  async suggestions(ids: number[], trx?: Knex): Promise<SuggestionRow[]> {
    if (!ids.length) return [];
    const rows = await (trx ?? this.knex())('pulseAiSuggestions').whereIn(
      'uncategorizedTransactionId',
      ids,
    );
    return rows.map((r) => this.readRow(r));
  }

  private readRow(r: Record<string, any>): SuggestionRow {
    return {
      uncategorizedTransactionId: r.uncategorizedTransactionId,
      bankAccountId: r.bankAccountId,
      lineKey: r.lineKey,
      direction: r.direction,
      accountId: r.accountId ?? null,
      transactionType: r.transactionType ?? null,
      vendor: r.vendor ?? '',
      confidence: Number(r.confidence),
      modelConfidence: Number(r.modelConfidence),
      note: r.note ?? null,
      status: r.status,
      model: r.model ?? null,
      cashflowTransactionId: r.cashflowTransactionId ?? null,
      finalAccountId: r.finalAccountId ?? null,
      attempts: Number(r.attempts ?? 0),
      error: r.error ?? null,
      decidedAt: time(r.decidedAt),
      decidedBy: r.decidedBy ?? null,
    };
  }

  /** Write a suggestion, replacing an earlier one for the same line. */
  async putSuggestion(s: {
    lineId: number;
    bankAccountId: number;
    lineKey: string;
    direction: Direction;
    accountId: number | null;
    transactionType: string | null;
    vendor: string;
    confidence: number;
    modelConfidence: number;
    note: string | null;
    status: string;
    model: string;
    attempts: number;
    error?: string | null;
  }) {
    const row = {
      uncategorizedTransactionId: s.lineId,
      bankAccountId: s.bankAccountId,
      lineKey: cut(s.lineKey, 80) ?? '',
      direction: s.direction,
      accountId: s.accountId,
      transactionType: s.transactionType,
      vendor: cut(s.vendor, 120) ?? '',
      confidence: Math.round(s.confidence * 1000) / 1000,
      modelConfidence: Math.round(s.modelConfidence * 1000) / 1000,
      note: cut(s.note, 255),
      status: s.status,
      model: s.model,
      cashflowTransactionId: null,
      finalAccountId: null,
      attempts: s.attempts,
      error: cut(s.error ?? null, 500),
      createdAt: now(),
      decidedAt: null,
      decidedBy: null,
    };
    await this.knex()('pulseAiSuggestions')
      .insert(row)
      .onConflict('uncategorizedTransactionId')
      .merge();
  }

  async updateSuggestion(
    id: number,
    values: Partial<
      Pick<
        SuggestionRow,
        | 'status'
        | 'cashflowTransactionId'
        | 'finalAccountId'
        | 'decidedBy'
        | 'note'
      >
    > & { decidedAt?: string | null },
    trx?: Knex,
  ) {
    await (trx ?? this.knex())('pulseAiSuggestions')
      .where('uncategorizedTransactionId', id)
      .update(values);
  }

  /** Lines the user corrected to this account, of this kind. */
  async corrections(
    key: string,
    direction: Direction,
    accountId: number,
    trx?: Knex,
  ): Promise<{ count: number; vendor: string }> {
    const rows = await (trx ?? this.knex())('pulseAiSuggestions')
      .select('vendor')
      .where({
        lineKey: key,
        direction,
        finalAccountId: accountId,
        status: SuggestionStatus.Corrected,
      })
      .orderBy('decidedAt', 'desc');
    return {
      count: rows.length,
      vendor: rows.find((r) => r.vendor)?.vendor ?? '',
    };
  }

  async startRun(model: string): Promise<number> {
    const [id] = await this.knex()('pulseAiRuns').insert({
      model,
      startedAt: now(),
    });
    return Number(id);
  }

  async finishRun(
    id: number,
    totals: {
      lines: number;
      auto: number;
      review: number;
      failed: number;
      inputTokens: number;
      outputTokens: number;
      cacheReadTokens: number;
      cacheWriteTokens: number;
      error: string | null;
    },
  ) {
    await this.knex()('pulseAiRuns')
      .where('id', id)
      .update({
        ...totals,
        error: cut(totals.error, 500),
        finishedAt: now(),
      });
  }

  async lastRun() {
    const r = await this.knex()('pulseAiRuns').orderBy('id', 'desc').first();
    if (!r) return null;
    return {
      started_at: time(r.startedAt),
      finished_at: time(r.finishedAt),
      model: r.model,
      lines: r.lines,
      auto: r.auto,
      review: r.review,
      failed: r.failed,
      input_tokens: r.inputTokens,
      output_tokens: r.outputTokens,
      cache_read_tokens: r.cacheReadTokens,
      cache_write_tokens: r.cacheWriteTokens,
      error: r.error ?? null,
    };
  }

  /** Lines still waiting for the user: in the review list and still unlabeled, not excluded, not picked up by a rule. */
  private waitingQuery() {
    return this.knex()('pulseAiSuggestions as s')
      .join(
        'uncategorizedCashflowTransactions as u',
        'u.id',
        's.uncategorizedTransactionId',
      )
      .where((q) =>
        q.whereIn('s.status', WAITING).orWhere((q2) =>
          // Claude could not be asked three times: the user labels it.
          q2
            .where('s.status', SuggestionStatus.Failed)
            .where('s.attempts', '>=', 3),
        ),
      )
      .where('u.categorized', false)
      .whereNull('u.excludedAt')
      .whereNull('u.recognizedTransactionId');
  }

  async counts() {
    const [waiting] = await this.waitingQuery().count({ n: '*' });
    const byStatus = await this.knex()('pulseAiSuggestions')
      .select('status')
      .count({ n: '*' })
      .groupBy('status');
    const [offers] = await this.knex()('pulseAiRuleOffers')
      .where('status', 'open')
      .count({ n: '*' });
    const of = (s: string) =>
      Number(byStatus.find((r) => r.status === s)?.n ?? 0);
    return {
      review: Number(waiting?.n ?? 0),
      auto: of(SuggestionStatus.Auto),
      accepted: of(SuggestionStatus.Accepted),
      corrected: of(SuggestionStatus.Corrected),
      undone: of(SuggestionStatus.Undone),
      failed: of(SuggestionStatus.Failed),
      rule_offers: Number(offers?.n ?? 0),
    };
  }

  private listColumns() {
    return [
      'u.id',
      'u.date',
      'u.amount',
      'u.payee',
      'u.description',
      'u.referenceNo',
      'u.currencyCode',
      's.bankAccountId',
      's.accountId',
      's.vendor',
      's.confidence',
      's.modelConfidence',
      's.note',
      's.status',
      's.finalAccountId',
      's.cashflowTransactionId',
      's.decidedAt',
      'b.name as bankAccountName',
      'a.name as accountName',
      'f.name as finalAccountName',
    ];
  }

  private listRow(r: Record<string, any>) {
    return {
      id: r.id,
      date: day(r.date),
      amount: Number(r.amount),
      payee: r.payee ?? null,
      description: r.description ?? null,
      reference_no: r.referenceNo ?? null,
      currency_code: r.currencyCode ?? null,
      bank_account: { id: r.bankAccountId, name: r.bankAccountName ?? null },
      account: r.accountId ? { id: r.accountId, name: r.accountName } : null,
      final_account: r.finalAccountId
        ? { id: r.finalAccountId, name: r.finalAccountName }
        : null,
      vendor: r.vendor ?? '',
      confidence: Number(r.confidence),
      model_confidence: Number(r.modelConfidence),
      note: r.note ?? null,
      status: r.status,
      cashflow_transaction_id: r.cashflowTransactionId ?? null,
      decided_at: time(r.decidedAt),
    };
  }

  private withNames(q: Knex.QueryBuilder) {
    return q
      .leftJoin('accounts as b', 'b.id', 's.bankAccountId')
      .leftJoin('accounts as a', 'a.id', 's.accountId')
      .leftJoin('accounts as f', 'f.id', 's.finalAccountId');
  }

  async review(limit = 500) {
    const rows = await this.withNames(this.waitingQuery())
      .select(this.listColumns())
      .orderBy([
        { column: 's.confidence', order: 'desc' },
        { column: 'u.date', order: 'desc' },
        { column: 'u.id', order: 'desc' },
      ])
      .limit(limit);
    return rows.map((r) => this.listRow(r));
  }

  async labeled(limit = 200) {
    const rows = await this.withNames(
      this.knex()('pulseAiSuggestions as s')
        .join(
          'uncategorizedCashflowTransactions as u',
          'u.id',
          's.uncategorizedTransactionId',
        )
        .whereIn('s.status', LABELED)
        .where('u.categorized', true),
    )
      .select(this.listColumns())
      .orderBy([
        { column: 's.decidedAt', order: 'desc' },
        { column: 'u.id', order: 'desc' },
      ])
      .limit(limit);
    return rows.map((r) => this.listRow(r));
  }

  async offers(status = 'open') {
    const rows = await this.knex()('pulseAiRuleOffers as o')
      .leftJoin('accounts as a', 'a.id', 'o.accountId')
      .select('o.*', 'a.name as accountName')
      .where('o.status', status)
      .orderBy('o.id', 'desc');
    return rows.map((r) => this.offerRow(r));
  }

  async offer(id: number) {
    const r = await this.knex()('pulseAiRuleOffers as o')
      .leftJoin('accounts as a', 'a.id', 'o.accountId')
      .select('o.*', 'a.name as accountName')
      .where('o.id', id)
      .first();
    return r ? this.offerRow(r) : null;
  }

  private offerRow(r: Record<string, any>) {
    return {
      id: r.id,
      line_key: r.lineKey,
      direction: r.direction as Direction,
      account: { id: r.accountId, name: r.accountName ?? null },
      vendor: r.vendor ?? '',
      status: r.status,
      bank_rule_id: r.bankRuleId ?? null,
      examples: r.examples,
      created_at: time(r.createdAt),
    };
  }

  /** Add an open offer unless one for this kind of line and account was ever made. Returns whether it was added. */
  async addOffer(
    o: {
      lineKey: string;
      direction: Direction;
      accountId: number;
      vendor: string;
      examples: number;
    },
    trx?: Knex,
  ): Promise<boolean> {
    const [res] = await (trx ?? this.knex())('pulseAiRuleOffers')
      .insert({
        lineKey: cut(o.lineKey, 80),
        direction: o.direction,
        accountId: o.accountId,
        vendor: cut(o.vendor, 120) ?? '',
        examples: o.examples,
        status: 'open',
        createdAt: now(),
      })
      .onConflict(['lineKey', 'direction', 'accountId'])
      .ignore();
    return Number(res) > 0;
  }

  async decideOffer(
    id: number,
    status: 'created' | 'dismissed',
    bankRuleId: number | null,
  ) {
    await this.knex()('pulseAiRuleOffers')
      .where('id', id)
      .update({ status, bankRuleId, decidedAt: now() });
  }
}
