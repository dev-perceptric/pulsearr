import { calculate } from './calc';
import {
  AccountMonth,
  buildFacts,
  mrrFacts,
  plainNote,
  topReasons,
} from './changes';
import { checkNumbers, collectNumbers, findNumbers } from './numbers';

describe('findNumbers', () => {
  it('reads money, percents, scale words and plain numbers', () => {
    const f = findNumbers(
      'Revenue was $12,345.67, up 12.5% to 1.2M users. Costs fell -$500 and €2k. Margin 40 percent. Seats: 245.',
    );
    expect(f.map((n) => [n.raw, n.value])).toEqual([
      ['$12,345.67', 12345.67],
      ['12.5%', 12.5],
      ['1.2M', 1200000],
      ['-$500', 500],
      ['€2k', 2000],
      ['40 percent', 40],
      ['245', 245],
    ]);
    expect(f[0].step).toBeCloseTo(0.01);
    expect(f[2].step).toBeCloseTo(100000);
  });

  it('skips dates, years, times, quarters, list markers and small counts', () => {
    const f = findNumbers(
      [
        '1. In November 2026 (2026-11-01 to Nov 30, 2026) at 10:30,',
        '2) the top 3 customers over 6 months in Q3 and FY2026 and 2025,',
        '- 3. see `PULSE_7` and B7.',
      ].join('\n'),
    );
    expect(f).toEqual([]);
  });

  it('checks small numbers when they are money or percents', () => {
    expect(findNumbers('$5 and 3% and 3.5').map((n) => n.raw)).toEqual([
      '$5',
      '3%',
      '3.5',
    ]);
  });
});

describe('checkNumbers', () => {
  const known = collectNumbers({
    revenue: 12345.678,
    churn_rate: 0.0412,
    mrr: -1180000,
    rows: [{ amount: '250.40' }, { note: 'paid $99.00' }],
    day: '2026-11-30',
  });

  it('passes numbers rounded from tool results', () => {
    const c = checkNumbers(
      'Revenue was $12,345.68 (about $12.3k, or $12,346). Churn was 4.12% (4.1%). MRR moved $1.18M (1.2M). A refund of $250.40 and $99.',
      known,
    );
    expect(c.unverified).toEqual([]);
    expect(c.checked).toBe(9);
  });

  it('flags numbers that did not come from a query', () => {
    const c = checkNumbers(
      'Revenue was $12,400.00 and churn 5%. Profit was $3,000.',
      known,
    );
    expect(c.unverified).toEqual(['$12,400.00', '5%', '$3,000']);
  });

  it('does not let a coarse number hide a wrong one', () => {
    expect(checkNumbers('$12,345.60', known).unverified).toEqual([
      '$12,345.60',
    ]);
  });
});

const acct = (
  accountId: number,
  name: string,
  type: string,
  current: number,
  previous: number,
): AccountMonth => ({ accountId, name, type, current, previous });

describe('what changed', () => {
  const profitRows = [
    acct(1, 'Subscription revenue', 'income', 50000, 42000),
    acct(2, 'Payroll', 'expense', -30000, -30000),
    acct(3, 'Contractors', 'expense', -9000, -2000),
    acct(4, 'Hosting', 'cost-of-goods-sold', -4100, -3900),
  ];
  const cashRows = [
    acct(1, 'Subscription revenue', 'income', 48000, 41000),
    acct(2, 'Payroll', 'expense', -30000, -30000),
    acct(3, 'Contractors', 'expense', -9000, -2000),
    acct(5, 'Laptops', 'fixed-asset', -12000, 0),
  ];
  const mrr = mrrFacts(
    51000,
    47500,
    {
      new: 4000,
      expansion: 1500,
      reactivation: 0,
      contraction: -500,
      churned: -1500,
    },
    [
      { customerId: 'cus_a', name: 'Acme', change: 3000, kinds: ['new'] },
      { customerId: 'cus_b', name: 'Beta', change: -1500, kinds: ['churned'] },
    ],
  );
  const facts = buildFacts({
    month: '2026-11',
    previousMonth: '2026-10',
    currency: 'usd',
    profitRows,
    cashRows,
    cashAtEnd: 250000,
    mrr,
  });

  it('works out profit, burn and MRR changes', () => {
    expect(facts.profit).toMatchObject({
      current: 6900,
      previous: 6100,
      change: 800,
      revenue: { current: 50000, previous: 42000 },
      costs: { current: 43100, previous: 35900 },
    });
    expect(facts.profit.drivers.map((d) => [d.label, d.change])).toEqual([
      ['Subscription revenue', 8000],
      ['Contractors', -7000],
      ['Hosting', -200],
    ]);
    // Cash in 48,000, out 51,000: burn 3,000. Before: in 41,000, out 32,000: cash grew 9,000 (burn -9,000).
    expect(facts.burn).toMatchObject({
      current: 3000,
      previous: -9000,
      change: 12000,
    });
    expect(facts.mrr).toMatchObject({
      current: 51000,
      previous: 47500,
      change: 3500,
    });
  });

  it('picks the three biggest reasons and tells each story once', () => {
    expect(facts.reasons.map((r) => [r.metric, r.label, r.change])).toEqual([
      ['cash', 'Laptops', -12000],
      ['profit', 'Subscription revenue', 8000],
      ['profit', 'Contractors', -7000],
    ]);
    // Contractors moved cash by the same amount: it is not listed again as a cash reason.
    const { reasons, ...rest } = facts;
    expect(reasons).toHaveLength(3);
    expect(
      topReasons(rest, 10).filter((r) => r.label === 'Contractors'),
    ).toHaveLength(1);
  });

  it('writes a plain note whose numbers all come from the facts', () => {
    const note = plainNote(facts);
    expect(note).toContain(
      'Profit was $6,900.00, up $800.00 from October 2026.',
    );
    expect(note).toContain(
      '1. Laptops: $0.00 last month, $12,000.00 this month.',
    );
    expect(checkNumbers(note, collectNumbers(facts)).unverified).toEqual([]);
  });

  it('leaves MRR out when Stripe is not connected', () => {
    const f = buildFacts({
      month: '2026-11',
      previousMonth: '2026-10',
      currency: 'usd',
      profitRows,
      cashRows: [],
      cashAtEnd: 0,
      mrr: null,
    });
    expect(f.mrr).toBeNull();
    expect(plainNote(f)).not.toContain('MRR');
  });
});

describe('calculate', () => {
  it('works out arithmetic', () => {
    expect(calculate('(51000 - 47500) / 47500 * 100')).toBeCloseTo(
      7.3684210526,
    );
    expect(calculate('0.1 + 0.2')).toBe(0.3);
    expect(calculate('-3 * -(2 + 1)')).toBe(9);
    expect(calculate('1,234.5 * 2')).toBe(2469);
  });
  it('refuses anything else', () => {
    expect(() => calculate('process.exit()')).toThrow('not allowed');
    expect(() => calculate('1 / 0')).toThrow('Division by zero');
    expect(() => calculate('(1 + 2')).toThrow('missing');
    expect(() => calculate('1 2')).toThrow('wrong place');
  });
});
