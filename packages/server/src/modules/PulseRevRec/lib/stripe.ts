// PulseARR B4: the stored Stripe rows (PulseStripe tables) as revenue schedule input (schedule.ts).
//
// Counted: paid invoices in the books' currency, each line net of its discounts (tax is not revenue). Paid and refund
// days are the company's days; service periods and early ends are Stripe's UTC days. A refund counts its revenue part:
// when the invoice had tax, the tax share of the refund is taken out.
import { dayIn } from '@/modules/PulseStripe/lib/books';
import { RevInput, RevInvoiceIn } from './schedule';

type Obj = Record<string, unknown>;

export type RevInvoiceRow = {
  id: string;
  customer_id: string | null;
  status: string | null;
  currency: string | null;
  /** UTC "YYYY-MM-DD HH:MM:SS". */
  paid_at: string | null;
  finalized_at: string | null;
  total: number | string | null;
  raw: Obj | null;
};

export type RevLineRow = {
  invoice_id: string;
  id: string;
  subscription_id: string | null;
  amount: number | string | null;
  discount_amount: number | string | null;
  currency: string | null;
  period_start: string | null;
  period_end: string | null;
};

export type RevRefundRow = {
  id: string;
  invoice_id: string | null;
  amount: number | string | null;
  status: string | null;
  created: string | null;
};

export type RevSubscriptionRow = { id: string; ended_at: string | null };

const num = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isFinite(n) ? n : 0;
};
const utcDay = (t: string | null) => (t ? t.slice(0, 10) : null);

/** The share of an invoice that is revenue (not tax), as [numerator, denominator]. */
function revenueShare(inv: RevInvoiceRow): [number, number] {
  const total = num(inv.total);
  const ex = inv.raw?.total_excluding_tax;
  if (total <= 0 || typeof ex !== 'number' || ex >= total) return [1, 1];
  return [ex, total];
}

export function toRevInput(
  rows: {
    invoices: RevInvoiceRow[];
    lines: RevLineRow[];
    refunds: RevRefundRow[];
    subscriptions: RevSubscriptionRow[];
  },
  opts: { currency: string; timeZone: string; asOf?: string },
): RevInput {
  const currency = opts.currency.toLowerCase();
  const linesBy = new Map<string, RevLineRow[]>();
  for (const l of rows.lines)
    linesBy.set(l.invoice_id, [...(linesBy.get(l.invoice_id) ?? []), l]);

  const invoices: RevInvoiceIn[] = [];
  const counted = new Map<string, RevInvoiceRow>();
  for (const inv of rows.invoices) {
    if (inv.status !== 'paid' || !inv.customer_id) continue;
    if ((inv.currency || '').toLowerCase() !== currency) continue;
    const when = inv.paid_at ?? inv.finalized_at;
    if (!when) continue;
    const ending = inv.raw?.ending_balance;
    invoices.push({
      id: inv.id,
      customerId: inv.customer_id,
      paidDay: dayIn(when, opts.timeZone),
      endingBalance: typeof ending === 'number' ? ending : null,
      lines: (linesBy.get(inv.id) ?? [])
        .filter((l) => !l.currency || l.currency.toLowerCase() === currency)
        .map((l) => ({
          id: l.id,
          subscriptionId: l.subscription_id,
          amount: num(l.amount) - num(l.discount_amount),
          start: utcDay(l.period_start),
          end: utcDay(l.period_end),
        })),
    });
    counted.set(inv.id, inv);
  }

  const refunds = rows.refunds
    .filter(
      (r) =>
        r.invoice_id &&
        counted.has(r.invoice_id) &&
        r.created &&
        (r.status == null ||
          r.status === 'succeeded' ||
          r.status === 'pending'),
    )
    .map((r) => {
      const [n, d] = revenueShare(counted.get(r.invoice_id!)!);
      return {
        id: r.id,
        invoiceId: r.invoice_id!,
        day: dayIn(r.created!, opts.timeZone),
        amount: Math.round((num(r.amount) * n) / d),
      };
    });

  const ends = rows.subscriptions
    .filter((s) => s.ended_at)
    .map((s) => ({ subscriptionId: s.id, day: utcDay(s.ended_at)! }));

  return { invoices, refunds, ends, asOf: opts.asOf };
}
