// PulseARR B5: line keys, account checks, the prompt and reading Claude's answer.
import { lowerCase } from 'lodash';
import {
  BookAccount,
  canLabel,
  ruleCategoryFor,
  transactionTypeFor,
} from './accounts';
import { lineKey } from './key';
import {
  LabelLine,
  PastLabel,
  historyOf,
  readAnswer,
  systemPrompt,
  userPrompt,
} from './prompt';

const accounts: BookAccount[] = [
  { id: 1000, code: '10001', name: 'Checking', type: 'bank' },
  { id: 1001, code: '10002', name: 'Savings', type: 'bank' },
  { id: 2000, code: '20001', name: 'Company card', type: 'credit-card' },
  { id: 3000, code: '30001', name: "Owner's equity", type: 'equity' },
  { id: 4000, code: '40001', name: 'Sales', type: 'income' },
  { id: 4100, code: '40002', name: 'Interest income', type: 'other-income' },
  { id: 5000, code: '50001', name: 'Hosting', type: 'cost-of-goods-sold' },
  { id: 6000, code: '60001', name: 'Meals', type: 'expense' },
  { id: 6100, code: '60002', name: 'Software', type: 'expense' },
  {
    id: 7000,
    code: '70001',
    name: 'Accounts payable',
    type: 'accounts-payable',
  },
];

describe('lineKey', () => {
  test.each([
    ['SQ *BLUE BOTTLE 4521 SAN FRANCISCO CA', 'blue bottle'],
    ['POS DEBIT CARD PURCHASE STARBUCKS #1234', 'starbucks'],
    ['AMZN Mktp US*2K4L19 Amzn.com/bill WA', 'amzn mktp'],
    ['PAYPAL *SPOTIFY 4029357733', 'spotify'],
    ['ACH DEBIT GUSTO PAYROLL 1234', 'gusto payroll'],
    ['1234 5678', ''],
    ['', ''],
  ])('%s → %s', (text, key) => expect(lineKey(text)).toBe(key));

  test('a key is always found inside the text the way bank rules compare it', () => {
    for (const text of [
      'SQ *BLUE BOTTLE 4521 SAN FRANCISCO CA',
      'AMZN Mktp US*2K4L19 Amzn.com/bill WA',
      'GitHub, Inc. GITHUB.COM CA',
      'AWS EMEA aws.amazon.co',
    ])
      expect(lowerCase(text)).toContain(lineKey(text));
  });
});

describe('accounts', () => {
  test('transaction types follow the direction and the account type', () => {
    expect(transactionTypeFor('out', 'expense')).toBe('OtherExpense');
    expect(transactionTypeFor('out', 'cost-of-goods-sold')).toBe(
      'OtherExpense',
    );
    expect(transactionTypeFor('out', 'equity')).toBe('OwnerDrawing');
    expect(transactionTypeFor('out', 'credit-card')).toBe('TransferToAccount');
    expect(transactionTypeFor('in', 'other-income')).toBe('OtherIncome');
    expect(transactionTypeFor('in', 'equity')).toBe('OwnerContribution');
    expect(transactionTypeFor('in', 'bank')).toBe('TransferFromAccount');
    expect(transactionTypeFor('in', 'expense')).toBeNull();
    expect(transactionTypeFor('out', 'income')).toBeNull();
    expect(transactionTypeFor('out', 'accounts-payable')).toBeNull();
  });

  test('never the bank account the line is in', () => {
    expect(canLabel(accounts[0], 'out', 1000)).toBe(false);
    expect(canLabel(accounts[1], 'out', 1000)).toBe(true);
  });

  test('bank rule categories', () => {
    expect(ruleCategoryFor('OtherExpense')).toBe('other_expense');
    expect(ruleCategoryFor('OwnerContribution')).toBe('owner_contribution');
    expect(ruleCategoryFor('TransferToAccount')).toBeNull();
  });
});

const lines: LabelLine[] = [
  {
    id: 11,
    bankAccountId: 1000,
    date: '2026-11-02',
    amount: -4.5,
    description: 'SQ *BLUE BOTTLE 4521 SAN FRANCISCO CA',
  },
  {
    id: 12,
    bankAccountId: 1000,
    date: '2026-11-03',
    amount: -49,
    description: 'GITHUB INC GITHUB.COM CA',
  },
  {
    id: 13,
    bankAccountId: 1000,
    date: '2026-11-04',
    amount: 2.13,
    description: 'INTEREST PAYMENT',
  },
  {
    id: 14,
    bankAccountId: 1000,
    date: '2026-11-05',
    amount: -120,
    description: 'SQ *BLUE BOTTLE CATERING',
  },
];

const past: PastLabel[] = [
  {
    text: 'SQ *BLUE BOTTLE 0912 OAKLAND CA',
    direction: 'out',
    amount: -6.25,
    accountId: 6000,
    count: 3,
  },
  {
    text: 'GITHUB INC GITHUB.COM CA',
    direction: 'out',
    amount: -49,
    accountId: 6100,
    count: 1,
  },
];

describe('the prompt', () => {
  test('lists only accounts a line can go to, sorted, and the past labels', () => {
    const s = systemPrompt([...accounts].reverse(), [...past].reverse());
    expect(s).toBe(systemPrompt(accounts, past)); // same bytes whatever the order: the cache holds
    expect(s).toContain("3000 | 30001 | Owner's equity | equity |");
    expect(s).not.toContain('Accounts payable');
    expect(s.indexOf('1000 |')).toBeLessThan(s.indexOf('6100 |'));
    expect(s).toContain(
      'SQ *BLUE BOTTLE 0912 OAKLAND CA | out | 6.25 | 6000 | 3',
    );
  });

  test('numbers the lines', () => {
    const u = userPrompt(lines);
    expect(u).toContain(
      '1 | 1000 | 2026-11-02 | out | 4.50 |  | SQ *BLUE BOTTLE',
    );
    expect(u).toContain(
      '3 | 1000 | 2026-11-04 | in | 2.13 |  | INTEREST PAYMENT',
    );
  });
});

describe('readAnswer', () => {
  const history = historyOf(past);
  const answer = {
    labels: [
      {
        line: 1,
        account_id: 6000,
        vendor: 'Blue Bottle Coffee',
        confidence: 0.8,
      },
      { line: 2, account_id: 6100, vendor: 'GitHub', confidence: 0.92 },
      { line: 3, account_id: 6000, vendor: 'Bank', confidence: 0.99 },
      { line: 4, account_id: 6100, vendor: 'Blue Bottle', confidence: 0.96 },
    ],
  };
  const out = readAnswer(answer, lines, accounts, history);

  test('agreeing with a kind of line labeled the same way twice or more raises the confidence', () => {
    expect(out[0]).toMatchObject({
      lineId: 11,
      accountId: 6000,
      vendor: 'Blue Bottle Coffee',
      modelConfidence: 0.8,
      confidence: 0.97,
    });
  });

  test('one past label is not enough to change anything', () => {
    expect(out[1]).toMatchObject({ accountId: 6100, confidence: 0.92 });
  });

  test('an account money in cannot come from is dropped', () => {
    expect(out[2]).toMatchObject({ accountId: null, confidence: 0 });
  });

  test('disagreeing with the past caps the confidence so the line waits for review', () => {
    expect(out[3]).toMatchObject({ accountId: 6100, confidence: 0.5 });
  });

  test('a line with no answer waits for review', () => {
    const r = readAnswer(
      { labels: [answer.labels[0]] },
      lines,
      accounts,
      history,
    );
    expect(r[1]).toMatchObject({ lineId: 12, accountId: null, confidence: 0 });
    expect(
      readAnswer(null, lines, accounts, history).every((x) => !x.accountId),
    ).toBe(true);
  });
});
