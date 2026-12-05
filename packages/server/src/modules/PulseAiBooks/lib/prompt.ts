// PulseARR B5: what Claude is asked, and how its answer is read.
//
// The system prompt holds the instructions, the chart of accounts and the company's past labels. It is the same for
// every batch of a run (and sorted, so it is byte for byte the same), so it is cached and later batches read it cheaply.
// The user message holds one batch of bank lines. The answer is JSON in a fixed shape (structured outputs).
import {
  BookAccount,
  Direction,
  LABEL_ACCOUNT_TYPES,
  canLabel,
  directionOf,
} from './accounts';
import { lineKey } from './key';

/** A bank line to label. */
export interface LabelLine {
  id: number;
  bankAccountId: number;
  date: string;
  amount: number;
  payee?: string | null;
  description?: string | null;
}

/** A past label: lines like this went to this account, this many times. */
export interface PastLabel {
  text: string;
  direction: Direction;
  amount: number;
  accountId: number;
  count: number;
}

/** What Claude says about one line, after checking. */
export interface Suggestion {
  lineId: number;
  accountId: number | null;
  vendor: string;
  /** Claude's own confidence. */
  modelConfidence: number;
  /** The confidence after checking against the company's past labels: the one compared with the bar. */
  confidence: number;
  note: string | null;
}

export const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    labels: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          line: { type: 'integer' },
          account_id: { type: 'integer' },
          vendor: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['line', 'account_id', 'vendor', 'confidence'],
        additionalProperties: false,
      },
    },
  },
  required: ['labels'],
  additionalProperties: false,
} as const;

const clean = (s: string | null | undefined, max = 120) =>
  (s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim().slice(0, max);

const money = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

export function systemPrompt(
  accounts: BookAccount[],
  past: PastLabel[],
): string {
  const chart = [...accounts]
    .filter((a) => LABEL_ACCOUNT_TYPES.includes(a.type))
    .sort((a, b) => a.id - b.id)
    .map(
      (a) =>
        `${a.id} | ${clean(a.code, 20)} | ${clean(a.name, 80)} | ${a.type} | ${clean(a.description, 160)}`,
    )
    .join('\n');
  const labels = [...past]
    .sort(
      (a, b) =>
        a.text.localeCompare(b.text) ||
        a.direction.localeCompare(b.direction) ||
        a.accountId - b.accountId,
    )
    .map(
      (p) =>
        `${clean(p.text)} | ${p.direction} | ${money(Math.abs(p.amount))} | ${p.accountId} | ${p.count}`,
    )
    .join('\n');
  return `You label bank transactions for a small company's books. For each bank line, pick the account it belongs to from the chart of accounts below, name the vendor or payer, and say how sure you are.

Rules:
- Money out (a negative amount) can only go to an account of type expense, other-expense, cost-of-goods-sold, equity (the owner taking money out), bank, cash or credit-card (a transfer, such as paying the company card).
- Money in (a positive amount) can only come from an account of type income, other-income, equity (the owner putting money in), bank, cash or credit-card (a transfer).
- Never pick the bank account the line is in.
- The company's past labels below show how this company keeps its books. When a line is like one of them, use the same account.
- confidence is the chance, from 0 to 1, that the company's bookkeeper would pick your account. Give 0.95 or more only when the line clearly matches a past label or could not belong anywhere else. Give less than 0.7 when you are choosing between accounts.
- vendor is the short name of the business or person (for example "Blue Bottle Coffee"), or "" when you can't tell.
- Return one label for every line, using its line number.

Chart of accounts (id | code | name | type | description):
${chart}

Past labels (text | in or out | usual amount | account id | times):
${labels || '(none yet)'}`;
}

export function userPrompt(lines: LabelLine[]): string {
  const rows = lines.map(
    (l, i) =>
      `${i + 1} | ${l.bankAccountId} | ${l.date} | ${directionOf(l.amount)} | ${money(Math.abs(l.amount))} | ${clean(l.payee)} | ${clean(l.description, 200)}`,
  );
  return `Label these bank lines (line | bank account id | date | in or out | amount | payee | description):
${rows.join('\n')}`;
}

/** A bank line the company labeled: its text (description, else payee), amount and account. */
export interface LabeledLine {
  text: string;
  amount: number;
  accountId: number;
}

/**
 * Group the company's labeled lines (latest first) into past labels: each kind of line (direction and line key) and
 * account, how many times, with the text and amount of the latest one. Keeps the kinds labeled most often.
 */
export function groupPastLabels(rows: LabeledLine[], max = 400): PastLabel[] {
  const groups = new Map<string, PastLabel>();
  for (const r of rows) {
    const text = (r.text ?? '').trim();
    const direction = directionOf(r.amount);
    const key = lineKey(text);
    if (!key || !r.accountId) continue;
    const id = `${direction}:${key}:${r.accountId}`;
    const g = groups.get(id);
    if (g) g.count += 1;
    else
      groups.set(id, {
        text,
        direction,
        amount: r.amount,
        accountId: r.accountId,
        count: 1,
      });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, max);
}

/** Whether a suggestion is labeled on its own. Every line below the bar waits for review. */
export function passesBar(
  s: { accountId: number | null; confidence: number },
  transactionType: string | null,
  settings: { autoLabel: boolean; threshold: number },
): boolean {
  return (
    settings.autoLabel &&
    s.accountId != null &&
    transactionType != null &&
    s.confidence >= settings.threshold
  );
}

interface RawLabel {
  line: number;
  account_id: number;
  vendor: string;
  confidence: number;
}

/** Past labels grouped by line key: account id → times. */
export type History = Map<string, Map<number, number>>;

export function historyOf(past: PastLabel[]): History {
  const h: History = new Map();
  for (const p of past) {
    const k = `${p.direction}:${lineKey(p.text)}`;
    if (!k.endsWith(':')) {
      const m = h.get(k) ?? new Map<number, number>();
      m.set(p.accountId, (m.get(p.accountId) ?? 0) + p.count);
      h.set(k, m);
    }
  }
  return h;
}

/**
 * Check Claude's answer for one batch. An account the line can't go to is dropped (confidence 0). When the company
 * has labeled this kind of line at least twice, always to the same account, agreeing with that raises the confidence
 * and disagreeing caps it below any sensible bar, so the line waits for review.
 */
export function readAnswer(
  json: unknown,
  lines: LabelLine[],
  accounts: BookAccount[],
  history: History,
): Suggestion[] {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const raw = new Map<number, RawLabel>();
  const list = (json as { labels?: RawLabel[] } | null)?.labels;
  if (Array.isArray(list))
    for (const r of list)
      if (r && Number.isInteger(r.line) && !raw.has(r.line)) raw.set(r.line, r);
  return lines.map((line, i) => {
    const r = raw.get(i + 1);
    const direction = directionOf(line.amount);
    if (!r)
      return {
        lineId: line.id,
        accountId: null,
        vendor: '',
        modelConfidence: 0,
        confidence: 0,
        note: 'No answer for this line.',
      };
    const modelConfidence = Math.min(1, Math.max(0, Number(r.confidence) || 0));
    const vendor = clean(r.vendor, 80);
    if (!canLabel(byId.get(r.account_id), direction, line.bankAccountId))
      return {
        lineId: line.id,
        accountId: null,
        vendor,
        modelConfidence,
        confidence: 0,
        note: 'The suggested account does not fit this line.',
      };
    let confidence = modelConfidence;
    let note: string | null = null;
    const seen = history.get(
      `${direction}:${lineKey(line.description || line.payee)}`,
    );
    if (seen && seen.size === 1) {
      const [[accountId, times]] = [...seen.entries()];
      if (times >= 2 && accountId === r.account_id) {
        confidence = Math.max(confidence, 0.97);
        note = `Labeled the same way ${times} times before.`;
      } else if (times >= 2) {
        confidence = Math.min(confidence, 0.5);
        note = `Lines like this went to another account ${times} times before.`;
      }
    }
    return {
      lineId: line.id,
      accountId: r.account_id,
      vendor,
      modelConfidence,
      confidence,
      note,
    };
  });
}
