import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { DeleteCashflowTransaction } from '../commands/DeleteCashflowTransaction.service';
import { events } from '@/common/events/events';
import { ICashflowTransactionUncategorizedPayload } from '@/modules/BankingCategorize/types/BankingCategorize.types';

@Injectable()
export class DeleteCashflowTransactionOnUncategorizeSubscriber {
  constructor(
    private readonly deleteCashflowTransactionService: DeleteCashflowTransaction,
  ) {}

  /**
   * Deletes the cashflow transaction once uncategorize the bank transaction.
   * @param {ICashflowTransactionUncategorizedPayload} payload
   */
  // PulseARR change: B6 month-end close. Errors stop the undo (and roll it back). Before, an error here (such as a
  // locked month) was swallowed: the line showed as not labeled while its bank transaction stayed in the books.
  @OnEvent(events.cashflow.onTransactionUncategorized, {
    suppressErrors: false,
  })
  public async deleteCashflowTransactionOnUncategorize({
    oldMainUncategorizedTransaction,
    trx,
  }: ICashflowTransactionUncategorizedPayload) {
    // Cannot continue if the main transaction does not reference to cashflow type.
    if (
      oldMainUncategorizedTransaction.categorizeRefType !==
      'CashflowTransaction'
    ) {
      return;
    }
    await this.deleteCashflowTransactionService.deleteCashflowTransaction(
      oldMainUncategorizedTransaction.categorizeRefId,
      trx,
    );
  }
}
