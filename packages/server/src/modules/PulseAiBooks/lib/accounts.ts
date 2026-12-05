// PulseARR B5: which accounts a bank line can be labeled to, and the bank transaction type that goes with each.
//
// A bank line is labeled the way Bigcapital's "categorize" does it: money out goes to an expense account (OtherExpense),
// to equity (OwnerDrawing) or to another bank or card account (TransferToAccount); money in comes from an income account
// (OtherIncome), equity (OwnerContribution) or another bank or card account (TransferFromAccount).

export type Direction = 'in' | 'out';

export interface BookAccount {
  id: number;
  code: string | null;
  name: string;
  type: string;
  description?: string | null;
}

const TYPES: Record<Direction, Record<string, string>> = {
  out: {
    expense: 'OtherExpense',
    'other-expense': 'OtherExpense',
    'cost-of-goods-sold': 'OtherExpense',
    equity: 'OwnerDrawing',
    bank: 'TransferToAccount',
    cash: 'TransferToAccount',
    'credit-card': 'TransferToAccount',
  },
  in: {
    income: 'OtherIncome',
    'other-income': 'OtherIncome',
    equity: 'OwnerContribution',
    bank: 'TransferFromAccount',
    cash: 'TransferFromAccount',
    'credit-card': 'TransferFromAccount',
  },
};

/** Account types a bank line can be labeled to, either way. */
export const LABEL_ACCOUNT_TYPES = [
  ...new Set([...Object.keys(TYPES.in), ...Object.keys(TYPES.out)]),
].sort();

export const directionOf = (amount: number): Direction =>
  amount > 0 ? 'in' : 'out';

/** The bank transaction type for a line going this way to an account of this type, or null when it can't. */
export const transactionTypeFor = (
  direction: Direction,
  accountType: string,
): string | null => TYPES[direction][accountType] ?? null;

/** Whether a line can be labeled to this account (never to the bank account the line is in). */
export const canLabel = (
  account: BookAccount | undefined,
  direction: Direction,
  bankAccountId: number,
): boolean =>
  !!account &&
  account.id !== bankAccountId &&
  transactionTypeFor(direction, account.type) != null;

/** Bank rules keep the category in snake case ("other_expense"). Transfers are not offered as rules. */
export const ruleCategoryFor = (transactionType: string): string | null =>
  ({
    OtherExpense: 'other_expense',
    OwnerDrawing: 'owner_drawing',
    OtherIncome: 'other_income',
    OwnerContribution: 'owner_contribution',
  })[transactionType] ?? null;
