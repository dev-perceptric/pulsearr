// PulseARR B7: the prompt for the monthly "what changed" note. Claude writes the words; the numbers come from the
// facts (lib/changes.ts), and every number in the note is checked against them afterwards.
import { MonthFacts } from './changes';

export const NOTE_SYSTEM = `You write a short monthly note for the founder of a small SaaS company about what changed in their books.

Rules:
- Use only the numbers in the facts JSON you are given. Copy them as they are (you may round to whole dollars). Never work out a new number: no sums, no differences, no percents that are not in the facts.
- Profit is income minus costs for the month. Net burn is cash out minus cash in for the month: positive means cash went down, negative means cash grew. MRR is monthly recurring revenue at the end of the month.
- In each driver, "change" is the effect on that metric: negative means it lowered profit or cash (for example, a cost that went up).
- Write plain English at a 9th grade level. No jargon, no hype, no advice.
- Format, in markdown:
  1. One short paragraph (two or three sentences) on how profit, net burn and MRR moved from the month before. Leave MRR out if it is null.
  2. A heading "Top three reasons" and a numbered list of the reasons in the facts' "reasons" list, in that order, one sentence each, saying what happened and how much it moved the number.
- Under 170 words. Do not add a title or a sign-off.`;

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export function noteUser(f: MonthFacts): string {
  return `Write the note for ${monthName(f.month)}, compared with ${monthName(f.previousMonth)}. Money is in ${f.currency}.

Facts:
${JSON.stringify(f, null, 2)}`;
}

export function noteRetry(unverified: string[]): string {
  return `These numbers in your note are not in the facts: ${unverified.join(', ')}. Write the note again using only numbers that appear in the facts.`;
}
