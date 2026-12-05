import { Inject, Injectable } from '@nestjs/common';
import { GetMatchedTransactionManualJournalsTransformer } from './GetMatchedTransactionManualJournalsTransformer';
import { GetMatchedTransactionsByType } from './GetMatchedTransactionsByType';
import { GetMatchedTransactionsFilter } from '../types';
import { ManualJournal } from '@/modules/ManualJournals/models/ManualJournal';
import { TransformerInjectable } from '@/modules/Transformer/TransformerInjectable.service';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';

@Injectable()
export class GetMatchedTransactionsByManualJournals extends GetMatchedTransactionsByType {
  constructor(
    private readonly transformer: TransformerInjectable,

    @Inject(ManualJournal.name)
    private readonly manualJournalModel: TenantModelProxy<typeof ManualJournal>,
  ) {
    super();
  }

  /**
   * Retrieve the matched transactions of manual journals.
   * @param {GetMatchedTransactionsFilter} filter
   * @returns
   */
  async getMatchedTransactions(
    filter: Omit<GetMatchedTransactionsFilter, 'transactionType'>,
  ) {
    // PulseARR change: the account id comes from the filter (upstream hard-coded 1000).
    const accountId = filter.accountId;

    // PulseARR change: built without withGraphJoined. Upstream called it inside onBuild, which fails with
    // "table metadata has not been fetched", so manual journals never showed as matches.
    const query = this.manualJournalModel()
      .query()
      .whereNotExists(ManualJournal.relatedQuery('matchedBankTransaction'))
      .modify('filterByPublished');

    if (accountId) {
      // Only journals that touch the bank account, with only those entries (the amount is what hit the bank).
      query
        .whereExists(
          ManualJournal.relatedQuery('entries').where('accountId', accountId),
        )
        .withGraphFetched('entries')
        .modifyGraph('entries', (b) => b.where('accountId', accountId));
    }
    if (filter.fromDate) {
      query.where('manual_journals.date', '>=', filter.fromDate);
    }
    if (filter.toDate) {
      query.where('manual_journals.date', '<=', filter.toDate);
    }
    if (filter.minAmount) {
      query.where('manual_journals.amount', '>=', filter.minAmount);
    }
    if (filter.maxAmount) {
      query.where('manual_journals.amount', '<=', filter.maxAmount);
    }
    const manualJournals = await query;
    return this.transformer.transform(
      manualJournals,
      new GetMatchedTransactionManualJournalsTransformer(),
    );
  }

  /**
   * Retrieves the matched transaction of manual journals.
   * @param {number} tenantId
   * @param {number} transactionId
   * @returns
   */
  public async getMatchedTransaction(transactionId: number) {
    const manualJournal = await this.manualJournalModel()
      .query()
      .findById(transactionId)
      .whereNotExists(ManualJournal.relatedQuery('matchedBankTransaction'))
      .throwIfNotFound();

    return this.transformer.transform(
      manualJournal,
      new GetMatchedTransactionManualJournalsTransformer(),
    );
  }
}
