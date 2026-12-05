// PulseARR B5: one labeling run.
//
// The bank rules run first, so a line a rule knows is never sent to Claude. The lines they miss go to Claude in
// batches, with the chart of accounts and the company's past labels (lib/prompt.ts). A line whose confidence is at or
// above the bar is labeled on its own (a normal "categorize", which the user can undo); every other line waits in the
// review list. Nothing below the bar is ever posted.
import { Injectable, Logger } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { CategorizeBankTransaction } from '@/modules/BankingCategorize/commands/CategorizeBankTransaction';
import { CategorizeBankTransactionDto } from '@/modules/BankingCategorize/dtos/CategorizeBankTransaction.dto';
import { RecognizeTranasctionsService } from '@/modules/BankingTranasctionsRegonize/commands/RecognizeTranasctions.service';
import { BookAccount, directionOf, transactionTypeFor } from '../lib/accounts';
import { lineKey } from '../lib/key';
import {
  historyOf,
  passesBar,
  readAnswer,
  systemPrompt,
  userPrompt,
} from '../lib/prompt';
import { PULSE_AI_ACTING, SuggestionStatus } from '../PulseAiBooks.constants';
import {
  PulseAiBooksStoreService,
  PendingLine,
  now,
} from './PulseAiBooksStore.service';
import { PulseAiLabelModelService } from './PulseAiLabelModel.service';

/** Lines labeled in one run. More are left for the next run, which is queued right away. */
const MAX_LINES_PER_RUN = 400;

export interface LabelRunResult {
  skipped?: string;
  lines: number;
  auto: number;
  review: number;
  failed: number;
  more: boolean;
}

export interface LineToPost {
  id: number;
  date: string;
  description?: string | null;
  payee?: string | null;
  referenceNo: string | null;
  currencyCode: string | null;
}

@Injectable()
export class PulseAiBooksLabelService {
  private readonly logger = new Logger(PulseAiBooksLabelService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly store: PulseAiBooksStoreService,
    private readonly models: PulseAiLabelModelService,
    private readonly recognize: RecognizeTranasctionsService,
    private readonly categorizeService: CategorizeBankTransaction,
  ) {}

  /**
   * Label a line through Bigcapital's own categorize, the way a user does it from the bank screen. PulseARR's own
   * subscriber skips the event (the CLS flag).
   */
  async post(
    line: LineToPost,
    account: BookAccount,
    transactionType: string,
  ): Promise<number | null> {
    const before = this.cls.get(PULSE_AI_ACTING);
    this.cls.set(PULSE_AI_ACTING, true);
    try {
      const dto = {
        date: line.date as unknown as Date,
        creditAccountId: account.id,
        transactionType,
        referenceNo: line.referenceNo || undefined,
        description: line.description || line.payee || undefined,
        exchangeRate: 1,
        currencyCode: line.currencyCode || undefined,
      } as unknown as CategorizeBankTransactionDto;
      await this.categorizeService.categorize(line.id, dto);
      return this.store.cashflowIdOf(line.id);
    } finally {
      this.cls.set(PULSE_AI_ACTING, before);
    }
  }

  async run(): Promise<LabelRunResult> {
    const empty = { lines: 0, auto: 0, review: 0, failed: 0, more: false };
    const settings = await this.store.settings();
    if (!settings.enabled) return { ...empty, skipped: 'off' };
    const model = this.models.get();
    if (!model) {
      await this.store.noteRun(
        'No Anthropic API key is set on the server (ANTHROPIC_API_KEY).',
      );
      return { ...empty, skipped: 'no key' };
    }
    if (!this.cls.get('userId') && settings.updatedBy)
      this.cls.set('userId', settings.updatedBy);

    // Bank rules first: a line a rule picks up is never sent to Claude.
    await this.recognize.recognizeTransactions();

    const lines = await this.store.pendingLines(MAX_LINES_PER_RUN + 1);
    const more = lines.length > MAX_LINES_PER_RUN;
    lines.splice(MAX_LINES_PER_RUN);
    if (!lines.length) {
      await this.store.noteRun(null);
      return empty;
    }

    const accounts = await this.store.accounts();
    const byId = new Map(accounts.map((a) => [a.id, a]));
    const past = await this.store.pastLabels();
    const history = historyOf(past);
    const system = systemPrompt(accounts, past);
    const runId = await this.store.startRun(model.name);
    const totals = {
      lines: lines.length,
      auto: 0,
      review: 0,
      failed: 0,
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      error: null as string | null,
    };
    const size = this.models.batchSize();
    for (let i = 0; i < lines.length; i += size) {
      const batch = lines.slice(i, i + size);
      let suggestions;
      try {
        const call = await model.label(system, userPrompt(batch));
        totals.inputTokens += call.usage.input;
        totals.outputTokens += call.usage.output;
        totals.cacheReadTokens += call.usage.cacheRead;
        totals.cacheWriteTokens += call.usage.cacheWrite;
        suggestions = readAnswer(call.json, batch, accounts, history);
      } catch (e) {
        const message = (e as Error).message || 'Claude could not be asked.';
        this.logger.warn(`label batch: ${message}`);
        totals.error = message;
        totals.failed += batch.length;
        for (const line of batch) await this.fail(line, model.name, message);
        continue;
      }
      for (let j = 0; j < batch.length; j += 1) {
        const line = batch[j];
        const s = suggestions[j];
        const direction = directionOf(line.amount);
        const account = s.accountId ? byId.get(s.accountId) : undefined;
        const transactionType = account
          ? transactionTypeFor(direction, account.type)
          : null;
        await this.store.putSuggestion({
          lineId: line.id,
          bankAccountId: line.bankAccountId,
          lineKey: lineKey(line.description || line.payee),
          direction,
          accountId: account ? account.id : null,
          transactionType,
          vendor: s.vendor,
          confidence: s.confidence,
          modelConfidence: s.modelConfidence,
          note: s.note,
          status: SuggestionStatus.Review,
          model: model.name,
          attempts: line.attempts + 1,
        });
        if (
          !account ||
          !transactionType ||
          !passesBar(s, transactionType, settings)
        ) {
          totals.review += 1;
          continue;
        }
        try {
          const cashflowId = await this.post(line, account, transactionType);
          await this.store.updateSuggestion(line.id, {
            status: SuggestionStatus.Auto,
            cashflowTransactionId: cashflowId,
            finalAccountId: account.id,
            decidedAt: now(),
          });
          totals.auto += 1;
        } catch (e) {
          // The line stays in the review list.
          const message = (e as Error).message || String(e);
          this.logger.warn(`auto label ${line.id}: ${message}`);
          await this.store.updateSuggestion(line.id, {
            note: `Could not label it on its own: ${message}`.slice(0, 255),
          });
          totals.review += 1;
        }
      }
    }
    await this.store.finishRun(runId, totals);
    await this.store.noteRun(totals.error);
    return {
      lines: totals.lines,
      auto: totals.auto,
      review: totals.review,
      failed: totals.failed,
      more,
    };
  }

  private async fail(line: PendingLine, model: string, error: string) {
    await this.store.putSuggestion({
      lineId: line.id,
      bankAccountId: line.bankAccountId,
      lineKey: lineKey(line.description || line.payee),
      direction: directionOf(line.amount),
      accountId: null,
      transactionType: null,
      vendor: '',
      confidence: 0,
      modelConfidence: 0,
      note: null,
      status: SuggestionStatus.Failed,
      model,
      attempts: line.attempts + 1,
      error,
    });
  }
}
