// PulseARR B7: what changed between two months, and why. Pure math on rows the data service reads from the books
// and the MRR tables. Every number in the monthly note comes from here.
//
// Money is in currency units (dollars), rounded to cents.

// "|| 0" turns -0 into 0, so it never shows as "-$0.00".
export const round2 = (n: number) => Math.round(n * 100) / 100 || 0;

export interface AccountMonth {
  accountId: number;
  name: string;
  /** income, other-income, cost-of-goods-sold, expense, other-expense, ... */
  type: string;
  /** The account's effect: on profit (income positive, costs negative) or on cash (money in positive). */
  current: number;
  previous: number;
}

export interface Driver {
  /** profit, cash or mrr. */
  metric: 'profit' | 'cash' | 'mrr';
  label: string;
  current: number;
  previous: number;
  /** current - previous, as its effect on the metric (a bigger expense is negative). */
  change: number;
}

export interface MrrKinds {
  new: number;
  expansion: number;
  reactivation: number;
  contraction: number;
  churned: number;
}

export interface MrrCustomerMove {
  customerId: string;
  name: string | null;
  /** The customer's MRR change in the month (signed). */
  change: number;
  kinds: string[];
}

export interface MonthFacts {
  month: string;
  previousMonth: string;
  currency: string;
  profit: {
    current: number;
    previous: number;
    change: number;
    revenue: { current: number; previous: number };
    costs: { current: number; previous: number };
    drivers: Driver[];
  };
  /** Net burn: cash out minus cash in for the month. Positive means cash went down. */
  burn: {
    current: number;
    previous: number;
    change: number;
    cashAtEnd: number;
    drivers: Driver[];
  };
  mrr: {
    current: number;
    previous: number;
    change: number;
    kinds: MrrKinds;
    customers: MrrCustomerMove[];
  } | null;
  /** The three biggest reasons, across profit, burn and MRR. */
  reasons: Driver[];
}

const INCOME = new Set(['income', 'other-income']);

/** The accounts that moved a metric the most, biggest first. */
export function topDrivers(
  metric: Driver['metric'],
  rows: AccountMonth[],
  count = 5,
): Driver[] {
  return rows
    .map((r) => ({
      metric,
      label: r.name,
      current: round2(r.current),
      previous: round2(r.previous),
      change: round2(r.current - r.previous),
    }))
    .filter((d) => Math.abs(d.change) >= 0.01)
    .sort(
      (a, b) =>
        Math.abs(b.change) - Math.abs(a.change) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, count);
}

export function profitFacts(rows: AccountMonth[]): MonthFacts['profit'] {
  const sum = (f: (r: AccountMonth) => boolean, k: 'current' | 'previous') =>
    round2(rows.filter(f).reduce((s, r) => s + r[k], 0));
  const income = (r: AccountMonth) => INCOME.has(r.type);
  const cost = (r: AccountMonth) => !INCOME.has(r.type);
  const current = sum(() => true, 'current');
  const previous = sum(() => true, 'previous');
  return {
    current,
    previous,
    change: round2(current - previous),
    revenue: {
      current: sum(income, 'current'),
      previous: sum(income, 'previous'),
    },
    // Costs as positive amounts.
    costs: {
      current: round2(-sum(cost, 'current')),
      previous: round2(-sum(cost, 'previous')),
    },
    drivers: topDrivers('profit', rows),
  };
}

/** `rows` hold each account's effect on cash (money in positive). Burn is the opposite of the month's net cash flow. */
export function burnFacts(
  rows: AccountMonth[],
  cashAtEnd: number,
): MonthFacts['burn'] {
  const net = (k: 'current' | 'previous') =>
    round2(rows.reduce((s, r) => s + r[k], 0));
  const current = round2(-net('current'));
  const previous = round2(-net('previous'));
  return {
    current,
    previous,
    // A positive change means more burn.
    change: round2(current - previous),
    cashAtEnd: round2(cashAtEnd),
    drivers: topDrivers('cash', rows),
  };
}

export function mrrFacts(
  current: number,
  previous: number,
  kinds: MrrKinds,
  customers: MrrCustomerMove[],
): NonNullable<MonthFacts['mrr']> {
  return {
    current: round2(current),
    previous: round2(previous),
    change: round2(current - previous),
    kinds: {
      new: round2(kinds.new),
      expansion: round2(kinds.expansion),
      reactivation: round2(kinds.reactivation),
      contraction: round2(kinds.contraction),
      churned: round2(kinds.churned),
    },
    customers: customers
      .filter((c) => Math.abs(c.change) >= 0.01)
      .map((c) => ({ ...c, change: round2(c.change) }))
      .sort(
        (a, b) =>
          Math.abs(b.change) - Math.abs(a.change) ||
          a.customerId.localeCompare(b.customerId),
      )
      .slice(0, 5),
  };
}

const KIND_LABEL: Record<keyof MrrKinds, string> = {
  new: 'New customers',
  expansion: 'Upgrades',
  reactivation: 'Customers who came back',
  contraction: 'Downgrades',
  churned: 'Cancellations',
};

/** MRR movements as drivers: money gained (new, upgrades, came back) and lost (downgrades, cancellations). */
export function mrrDrivers(mrr: MonthFacts['mrr']): Driver[] {
  if (!mrr) return [];
  return (Object.keys(KIND_LABEL) as (keyof MrrKinds)[])
    .map((k) => {
      const lost = k === 'contraction' || k === 'churned';
      const amount = Math.abs(mrr.kinds[k]);
      return {
        metric: 'mrr' as const,
        label: KIND_LABEL[k],
        current: lost ? -amount : amount,
        previous: 0,
        change: round2(lost ? -amount : amount),
      };
    })
    .filter((d) => Math.abs(d.change) >= 0.01);
}

/**
 * The three biggest reasons across profit, burn and MRR, by size. A cash driver with the same account and the same
 * change as a profit driver is the same story told twice: only the profit one is kept.
 */
export function topReasons(
  facts: Omit<MonthFacts, 'reasons'>,
  count = 3,
): Driver[] {
  const profit = facts.profit.drivers;
  const cash = facts.burn.drivers.filter(
    (c) =>
      !profit.some(
        (p) => p.label === c.label && Math.abs(p.change - c.change) < 1,
      ),
  );
  return [...profit, ...cash, ...mrrDrivers(facts.mrr)]
    .sort(
      (a, b) =>
        Math.abs(b.change) - Math.abs(a.change) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, count);
}

export function buildFacts(input: {
  month: string;
  previousMonth: string;
  currency: string;
  profitRows: AccountMonth[];
  cashRows: AccountMonth[];
  cashAtEnd: number;
  mrr: MonthFacts['mrr'];
}): MonthFacts {
  const base = {
    month: input.month,
    previousMonth: input.previousMonth,
    currency: input.currency,
    profit: profitFacts(input.profitRows),
    burn: burnFacts(input.cashRows, input.cashAtEnd),
    mrr: input.mrr,
  };
  return { ...base, reasons: topReasons(base) };
}

const money = (n: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(n || 0);
  } catch {
    return n.toFixed(2);
  }
};

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

function reasonText(r: Driver, currency: string): string {
  const m = (n: number) => money(Math.abs(n), currency);
  if (r.metric === 'mrr')
    return `${r.label} ${r.change >= 0 ? 'added' : 'took away'} ${m(r.change)} of MRR.`;
  const what = r.metric === 'profit' ? 'profit' : 'cash';
  return `${r.label}: ${m(r.previous)} last month, ${m(r.current)} this month. That ${r.change >= 0 ? 'added' : 'took'} ${m(r.change)} ${r.change >= 0 ? 'to' : 'from'} ${what}.`;
}

/** The note written without AI, from the facts alone. Used when Claude can't be asked or its note fails the check. */
export function plainNote(f: MonthFacts): string {
  const m = (n: number) => money(n, f.currency);
  const up = (n: number) => (n >= 0 ? 'up' : 'down');
  const lines = [
    `- Profit was ${m(f.profit.current)}, ${up(f.profit.change)} ${m(Math.abs(f.profit.change))} from ${monthName(f.previousMonth)}.`,
    f.burn.current >= 0
      ? `- Net burn was ${m(f.burn.current)} (${m(f.burn.previous)} the month before). Cash at the end of the month: ${m(f.burn.cashAtEnd)}.`
      : `- Cash grew by ${m(-f.burn.current)} (net burn the month before: ${m(f.burn.previous)}). Cash at the end of the month: ${m(f.burn.cashAtEnd)}.`,
  ];
  if (f.mrr)
    lines.push(
      `- MRR was ${m(f.mrr.current)}, ${up(f.mrr.change)} ${m(Math.abs(f.mrr.change))}.`,
    );
  if (f.reasons.length) {
    lines.push('', '**Top reasons**', '');
    f.reasons.forEach((r, i) =>
      lines.push(`${i + 1}. ${reasonText(r, f.currency)}`),
    );
  }
  return lines.join('\n');
}
