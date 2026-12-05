// PulseARR B5: the accuracy test set and the scoring. The stand-in below only checks the counting; it says nothing
// about how well Claude labels (run eval/run.ts with an API key for that).
import { canLabel, directionOf } from '../lib/accounts';
import { LabelCall, LabelModel } from '../lib/claude';
import { EvalDataset, buildDataset } from './dataset';
import { evaluate } from './run';

const data = buildDataset();

describe('the test set', () => {
  test('2,000 lines, the same every time', () => {
    expect(data.lines).toHaveLength(2000);
    expect(buildDataset().lines).toEqual(data.lines);
    expect(data.history.length).toBeGreaterThan(1500);
  });

  test('every right account fits its line', () => {
    const byId = new Map(data.accounts.map((a) => [a.id, a]));
    for (const l of data.lines)
      expect(
        canLabel(byId.get(l.accountId), directionOf(l.amount), l.bankAccountId),
      ).toBe(true);
  });

  test('some vendors are not in the past labels', () => {
    const fresh = data.lines.filter((l) => !l.known).length;
    expect(fresh).toBeGreaterThan(200);
    expect(fresh).toBeLessThan(600);
  });
});

/** Right for odd line numbers in each batch (at 0.95), wrong for even ones (at 0.6). */
function halfRight(d: EvalDataset, failCall?: number): LabelModel {
  // The prompt squeezes runs of spaces, so the lookup does too.
  const squeeze = (t: string) => t.replace(/\s+/g, ' ').trim();
  const right = new Map(
    d.lines.map((l) => [squeeze(l.description), l.accountId]),
  );
  let calls = 0;
  return {
    name: 'half-right',
    async label(_system: string, user: string): Promise<LabelCall> {
      calls += 1;
      if (calls === failCall) throw new Error('overloaded');
      const labels = user
        .split('\n')
        .slice(1)
        .map((row) => {
          const cells = row.split(' | ');
          const n = Number(cells[0]);
          const account = right.get(squeeze(cells[6]))!;
          const wrong = cells[3] === 'in' ? 4101 : 6300;
          return n % 2
            ? { line: n, account_id: account, vendor: '', confidence: 0.95 }
            : {
                line: n,
                account_id: account === wrong ? 6301 : wrong,
                vendor: '',
                confidence: 0.6,
              };
        });
      return {
        json: { labels },
        usage: { input: 10, output: 1, cacheRead: 0, cacheWrite: 0 },
      };
    },
  };
}

describe('scoring', () => {
  const opts = { threshold: 0.9, batch: 40, concurrency: 3, limit: 400 };

  test('counts right accounts and never posts below the bar', async () => {
    const r = await evaluate(halfRight(data), data, opts);
    expect(r.lines).toBe(400);
    expect(r.accuracy_pct).toBe(50);
    expect(r.posted_below_bar).toBe(0);
    expect(r.labeled_on_its_own.right_pct).toBeGreaterThan(95);
    expect(r.usage.input).toBe(100);
    expect(r.passed).toBe(false);
  });

  test('a batch Claude could not label is wrong and waits for review', async () => {
    const r = await evaluate(halfRight(data, 3), data, opts);
    expect(r.failed_batches).toBe(1);
    expect(r.accuracy_pct).toBe(45);
    expect(r.posted_below_bar).toBe(0);
    expect(r.errors).toEqual(['overloaded']);
  });
});
