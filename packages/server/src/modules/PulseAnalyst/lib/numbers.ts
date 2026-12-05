// PulseARR B7: every number in an answer must come from a query. This finds the numbers in a piece of text and checks
// each one against the numbers the tools returned (and the numbers in the question itself).
//
// A number matches when the text shows it rounded from a tool's number: "$1,235" matches 1234.56, "$1.2M" matches
// 1,180,000, "12.5%" matches 0.125 or 12.5. Signs are ignored ("a loss of $500" for -500). Dates, years, times and
// small plain counts (0 to 12, like "top 3" or "6 months") are not checked.

export interface FoundNumber {
  /** The number as written, like "$1,234.56" or "12.5%". */
  raw: string;
  /** Its value in plain units (millions spelled out, sign dropped). */
  value: number;
  /** The smallest step the text shows, in plain units: 0.01 for "1.25", 100000 for "1.2M". */
  step: number;
  percent: boolean;
  money: boolean;
}

export interface NumberCheck {
  /** How many numbers were checked. */
  checked: number;
  /** The numbers that did not come from a query, as written. */
  unverified: string[];
}

const SCALE: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  mm: 1e6,
  million: 1e6,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
};

const MONTHS =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

/** Parts of the text that hold numbers that are not amounts: dates, times, years next to months, quarters. */
const NOT_AMOUNTS = new RegExp(
  [
    '\\b\\d{4}-\\d{2}(?:-\\d{2})?\\b', // 2026-11-30, 2026-11
    '\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b', // 11/30/2026
    '\\b\\d{1,2}:\\d{2}(?::\\d{2})?\\b', // 10:30
    `\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b`, // Nov 30, 2026
    `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\.?(?:,?\\s+\\d{4})?\\b`, // 30 Nov 2026
    `\\b(?:${MONTHS})\\.?\\s+\\d{4}\\b`, // November 2026
    '\\b(?:Q[1-4]|H[12]|FY)\\s*\\d{2,4}\\b', // Q3 2026, FY2026
    '\\bQ[1-4]\\b',
  ].join('|'),
  'gi',
);

/** An amount: an optional sign or currency mark, digits (with commas), decimals, then %, or a scale word. */
const AMOUNT =
  /(?<![\w.])(-|−|\+)?\s?([$€£¥]|USD\s?|EUR\s?|GBP\s?)?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?:\s?(%|percent\b)|\s?(k|thousand|mm|m|million|bn|b|billion)\b)?/gi;

/** List markers at the start of a line ("1. ", "2) ", "- 3. "). */
const LIST_MARKER = /^(\s*(?:[-*]\s+)?)\d{1,2}[.)]\s/gm;

/** Find the numbers in a piece of text that need checking. */
export function findNumbers(text: string): FoundNumber[] {
  const clean = (text || '')
    .replace(/`[^`]*`/g, ' ')
    .replace(LIST_MARKER, '$1 ')
    .replace(NOT_AMOUNTS, ' ');
  const out: FoundNumber[] = [];
  for (const m of clean.matchAll(AMOUNT)) {
    const [raw, , currency, whole, decimals, pct, scaleWord] = m;
    const digits = whole.replace(/,/g, '');
    const d = decimals ?? '';
    const scale = scaleWord ? SCALE[scaleWord.toLowerCase()] : 1;
    const base = Number(`${digits}${d ? `.${d}` : ''}`);
    if (!Number.isFinite(base)) continue;
    const percent = !!pct;
    const money = !!currency;
    const value = base * scale;
    // A plain number with no decimals, no %, no currency and no scale: a year or a small count is not checked.
    if (!percent && !money && !scaleWord && !d) {
      if (value <= 12) continue;
      if (value >= 1900 && value <= 2100 && !whole.includes(',')) continue;
    }
    out.push({
      raw: raw.trim(),
      value,
      step: Math.pow(10, -d.length) * scale,
      percent,
      money,
    });
  }
  return out;
}

/** Every number in a tool result (or any JSON), as plain values. Numeric strings count; dates do not. */
export function collectNumbers(data: unknown, into: number[] = []): number[] {
  if (data == null) return into;
  if (typeof data === 'number') {
    if (Number.isFinite(data)) into.push(data);
  } else if (typeof data === 'string') {
    if (/^-?\d+(\.\d+)?$/.test(data.trim())) into.push(Number(data));
    else if (data.length < 4000)
      for (const f of findNumbers(data)) into.push(f.value);
  } else if (Array.isArray(data)) {
    for (const v of data) collectNumbers(v, into);
  } else if (typeof data === 'object') {
    for (const v of Object.values(data as Record<string, unknown>))
      collectNumbers(v, into);
  }
  return into;
}

/** Whether a number as written could be a known number, rounded the way the text shows it. */
export function matches(found: FoundNumber, known: number): boolean {
  const k = Math.abs(known);
  const tolerance = found.step / 2 + 1e-9 * Math.max(1, k);
  if (Math.abs(k - found.value) <= tolerance) return true;
  // Rates come back as fractions (0.125) and are written as percents (12.5%).
  if (found.percent && Math.abs(k * 100 - found.value) <= tolerance)
    return true;
  return false;
}

/**
 * Check the numbers in a text against the known numbers (from tool results, the question, the facts given). The
 * answer passes when `unverified` is empty.
 */
export function checkNumbers(text: string, known: number[]): NumberCheck {
  const found = findNumbers(text);
  const values = [...new Set(known.filter((n) => Number.isFinite(n)))];
  const unverified: string[] = [];
  for (const f of found) {
    if (!values.some((k) => matches(f, k))) unverified.push(f.raw);
  }
  return { checked: found.length, unverified: [...new Set(unverified)] };
}
