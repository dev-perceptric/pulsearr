// PulseARR B5: the review list (accept, label another way, undo), lines labeled from the normal bank screen, and the
// "make a bank rule?" offers.
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Knex } from 'knex';
import { ClsService } from 'nestjs-cls';
import { UncategorizeBankTransactionService } from '@/modules/BankingCategorize/commands/UncategorizeBankTransaction.service';
import { CreateBankRuleService } from '@/modules/BankRules/commands/CreateBankRule.service';
import { CreateBankRuleDto } from '@/modules/BankRules/dtos/BankRule.dto';
import {
  Direction,
  canLabel,
  directionOf,
  ruleCategoryFor,
  transactionTypeFor,
} from '../lib/accounts';
import {
  PULSE_AI_ACTING,
  RULE_OFFER_AFTER,
  SuggestionStatus,
} from '../PulseAiBooks.constants';
import { PulseAiBooksLabelService } from './PulseAiBooksLabel.service';
import {
  LABELED,
  PulseAiBooksStoreService,
  WAITING,
  now,
} from './PulseAiBooksStore.service';

const CAN_DECIDE: string[] = [...WAITING, SuggestionStatus.Failed];

@Injectable()
export class PulseAiBooksReviewService {
  private readonly logger = new Logger(PulseAiBooksReviewService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly store: PulseAiBooksStoreService,
    private readonly labeler: PulseAiBooksLabelService,
    private readonly uncategorizeService: UncategorizeBankTransactionService,
    private readonly createRule: CreateBankRuleService,
  ) {}

  private userId(): number | null {
    return this.cls.get('userId') ?? null;
  }

  /** Accept PulseARR's suggestion for each line. */
  async accept(ids: number[]) {
    const out: { id: number; ok: boolean; error?: string }[] = [];
    for (const id of ids) {
      try {
        const s = await this.store.suggestion(id);
        if (!s || !CAN_DECIDE.includes(s.status) || !s.accountId)
          throw new BadRequestException('There is no suggestion to accept.');
        await this.label(id, s.accountId);
        out.push({ id, ok: true });
      } catch (e) {
        out.push({ id, ok: false, error: (e as Error).message });
      }
    }
    return out;
  }

  /** Label a line to an account: the suggested one (accepted) or another (corrected). */
  async label(id: number, accountId: number) {
    const line = await this.store.line(id);
    if (!line) throw new NotFoundException('This bank line was not found.');
    if (line.categorized)
      throw new BadRequestException('This line is already labeled.');
    if (line.excluded) throw new BadRequestException('This line is excluded.');
    const direction = directionOf(line.amount);
    const account = (await this.store.accounts()).find(
      (a) => a.id === accountId,
    );
    if (!account || !canLabel(account, direction, line.bankAccountId))
      throw new BadRequestException('This account does not fit this line.');
    const transactionType = transactionTypeFor(direction, account.type)!;
    const cashflowId = await this.labeler.post(line, account, transactionType);
    const s = await this.store.suggestion(id);
    if (!s) return { id, status: null, offer: false };
    const status =
      s.accountId === accountId
        ? SuggestionStatus.Accepted
        : SuggestionStatus.Corrected;
    await this.store.updateSuggestion(id, {
      status,
      cashflowTransactionId: cashflowId,
      finalAccountId: accountId,
      decidedAt: now(),
      decidedBy: this.userId(),
    });
    const offer =
      status === SuggestionStatus.Corrected &&
      (await this.maybeOffer(s.lineKey, s.direction, accountId));
    return { id, status, offer };
  }

  /** Undo a labeled line: the bank transaction is deleted and the line goes back to the review list. */
  async undo(id: number) {
    const s = await this.store.suggestion(id);
    if (!s || !(LABELED as string[]).includes(s.status))
      throw new BadRequestException('This line was not labeled here.');
    const line = await this.store.line(id);
    if (line?.categorized) {
      const before = this.cls.get(PULSE_AI_ACTING);
      this.cls.set(PULSE_AI_ACTING, true);
      try {
        await this.uncategorizeService.uncategorize(id);
      } finally {
        this.cls.set(PULSE_AI_ACTING, before);
      }
    }
    await this.store.updateSuggestion(id, {
      status: SuggestionStatus.Undone,
      cashflowTransactionId: null,
      finalAccountId: null,
      decidedAt: now(),
      decidedBy: this.userId(),
    });
    return { id, status: SuggestionStatus.Undone };
  }

  /**
   * After a correction: when the same kind of line has been corrected to the same account twice, offer a bank rule.
   * Only for accounts a rule can assign (no transfers) and only once for each kind of line and account.
   */
  async maybeOffer(
    key: string,
    direction: Direction,
    accountId: number,
    trx?: Knex,
  ): Promise<boolean> {
    if (!key) return false;
    const account = (await this.store.accounts()).find(
      (a) => a.id === accountId,
    );
    const type = account ? transactionTypeFor(direction, account.type) : null;
    if (!type || !ruleCategoryFor(type)) return false;
    const { count, vendor } = await this.store.corrections(
      key,
      direction,
      accountId,
      trx,
    );
    if (count < RULE_OFFER_AFTER) return false;
    return this.store.addOffer(
      { lineKey: key, direction, accountId, vendor, examples: count },
      trx,
    );
  }

  /** Make the bank rule an offer describes: "description contains <key>" assigns the account (and the vendor). */
  async acceptOffer(id: number) {
    const o = await this.store.offer(id);
    if (!o) throw new NotFoundException('This offer was not found.');
    if (o.status !== 'open')
      throw new BadRequestException('This offer was already answered.');
    const account = (await this.store.accounts()).find(
      (a) => a.id === o.account.id,
    );
    const type = account ? transactionTypeFor(o.direction, account.type) : null;
    const category = type ? ruleCategoryFor(type) : null;
    if (!account || !category)
      throw new BadRequestException('A bank rule cannot assign this account.');
    const dto = {
      name: `${o.vendor || o.line_key} (PulseARR)`.slice(0, 120),
      applyIfTransactionType: o.direction === 'in' ? 'deposit' : 'withdrawal',
      conditionsType: 'and',
      conditions: [
        { field: 'description', comparator: 'contains', value: o.line_key },
      ],
      assignCategory: category,
      assignAccountId: account.id,
      ...(o.vendor ? { assignPayee: o.vendor } : {}),
    } as CreateBankRuleDto;
    const rule = await this.createRule.createBankRule(dto);
    await this.store.decideOffer(id, 'created', rule.id);
    return { id, status: 'created', bank_rule_id: rule.id };
  }

  async dismissOffer(id: number) {
    const o = await this.store.offer(id);
    if (!o) throw new NotFoundException('This offer was not found.');
    if (o.status !== 'open')
      throw new BadRequestException('This offer was already answered.');
    await this.store.decideOffer(id, 'dismissed', null);
    return { id, status: 'dismissed' };
  }

  /** A line PulseARR suggested was labeled from the normal bank screen: note how, and offer a rule after corrections. */
  async categorizedElsewhere(
    lineIds: number[],
    creditAccountId: number | null,
    trx?: Knex,
  ) {
    if (this.cls.get(PULSE_AI_ACTING) || !creditAccountId) return;
    const rows = await this.store.suggestions(lineIds, trx);
    for (const s of rows) {
      if (!CAN_DECIDE.includes(s.status)) continue;
      const status =
        s.accountId === creditAccountId
          ? SuggestionStatus.Accepted
          : SuggestionStatus.Corrected;
      await this.store.updateSuggestion(
        s.uncategorizedTransactionId,
        {
          status,
          finalAccountId: creditAccountId,
          decidedAt: now(),
          decidedBy: this.userId(),
        },
        trx,
      );
      if (status === SuggestionStatus.Corrected)
        await this.maybeOffer(s.lineKey, s.direction, creditAccountId, trx);
    }
  }

  /** A labeled line was undone from the normal bank screen: it goes back to the review list. */
  async uncategorizedElsewhere(lineIds: number[], trx?: Knex) {
    if (this.cls.get(PULSE_AI_ACTING)) return 0;
    const rows = await this.store.suggestions(lineIds, trx);
    for (const s of rows) {
      if (!(LABELED as string[]).includes(s.status)) continue;
      await this.store.updateSuggestion(
        s.uncategorizedTransactionId,
        {
          status: SuggestionStatus.Undone,
          cashflowTransactionId: null,
          finalAccountId: null,
          decidedAt: now(),
          decidedBy: this.userId(),
        },
        trx,
      );
    }
    // Lines PulseARR never saw are new to it: label them on the next run.
    return lineIds.length - rows.length;
  }
}
