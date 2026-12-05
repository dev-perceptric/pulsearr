// PulseARR B5: the "kind" of a bank line, from its description. Lines of the same kind come from the same place
// ("SQ *BLUE BOTTLE 4521 SAN FRANCISCO" and "SQ *BLUE BOTTLE 0912 OAKLAND" are both "blue bottle").
//
// The key is up to two words in a row from the description, written the way lodash's lowerCase writes it. Bank rules
// compare text the same way, so a rule "description contains <key>" matches every line the key came from.
import { lowerCase } from 'lodash';

/** Words that say how the money moved, not where it went. Skipped at the start of a description. */
const NOISE = new Set([
  'ach',
  'pos',
  'debit',
  'credit',
  'card',
  'purchase',
  'payment',
  'pmt',
  'online',
  'web',
  'recurring',
  'checkcard',
  'visa',
  'mc',
  'withdrawal',
  'deposit',
  'from',
  'to',
  'the',
  'sq',
  'tst',
  'pp',
  'paypal',
  'sp',
  'in',
  'ext',
  'ppd',
  'ccd',
  'id',
  'des',
  'orig',
  'co',
  'name',
  'ref',
  'dbt',
  'crd',
  'pur',
  'ap',
]);

const useful = (w: string) => w.length > 1 && !/\d/.test(w) && !NOISE.has(w);

/** The key of a line, or '' when the text has no useful words. */
export function lineKey(description: string | null | undefined): string {
  const words = lowerCase(description ?? '')
    .split(' ')
    .filter(Boolean);
  const start = words.findIndex(useful);
  if (start < 0) return '';
  const out = [words[start]];
  const next = words[start + 1];
  if (next && next.length > 1 && !/\d/.test(next)) out.push(next);
  return out.join(' ');
}

/** The text a line is known by: its payee when it has one, else its description. */
export const lineText = (line: {
  payee?: string | null;
  description?: string | null;
}) => [line.payee, line.description].filter(Boolean).join(' · ');
