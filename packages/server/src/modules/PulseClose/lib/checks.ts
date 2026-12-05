// PulseARR B6: the month-end checklist, as data.

export type CheckStatus = 'pass' | 'fail' | 'skip';

export type CheckId =
  | 'unlabeled'
  | 'reconciled'
  | 'receipts'
  | 'stripe_clearing'
  | 'revenue_recognition'
  | 'balances';

export interface CheckItem {
  /** What the item is: a bank line, an account, an expense or a bank transaction. */
  kind: 'bank_line' | 'account' | 'expense' | 'bank_transaction';
  id: number;
  date?: string | null;
  amount?: number | null;
  text: string;
  detail?: string | null;
  href?: string | null;
  /** For receipts: the record a file is attached to. */
  modelRef?: 'Expense' | 'BankTransaction';
}

export interface CloseCheck {
  id: CheckId;
  title: string;
  status: CheckStatus;
  summary: string;
  count: number;
  items: CheckItem[];
  fix?: { label: string; href: string } | null;
}

/** Spending over this, in the company's currency, needs a receipt. */
export const RECEIPT_OVER = 75;

/** The most items each check lists. The count is always the full number. */
export const MAX_ITEMS = 50;

/** Money is compared to the cent. */
export const CENT = 0.005;

export const passed = (checks: CloseCheck[]) =>
  checks.every((c) => c.status !== 'fail');

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
