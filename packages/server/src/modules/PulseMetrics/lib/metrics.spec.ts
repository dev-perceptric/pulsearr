// PulseARR B3: the metrics against numbers worked out by hand. Four customers, in cents:
//   A  new 2026-01-01 +1000, expansion 2026-02-10 +500                       (MRR 1500)
//   B  new 2026-01-15 +2000, churn 2026-02-20 -2000                          (MRR 0)
//   C  new 2026-02-05 +3000                                                  (MRR 3000)
//   D  new 2026-01-05 +1000, contraction 2026-02-12 -400, churn 2026-03-03 -600, reactivation 2026-03-20 +800
// February: MRR 4000 at start (A, B, D) and 5100 at end (A, C, D), 3 active customers at both ends.
import { strict as assert } from 'node:assert';
import {
  CustomerDayIn,
  Daily,
  MovementIn,
  cashRunway,
  dailyTotals,
  periods,
  previousWindow,
  retention,
  windowMetrics,
} from './metrics';

const M = (
  day: string,
  kind: MovementIn['kind'],
  amount: number,
): MovementIn => ({ day, kind, amount });
const movements: MovementIn[] = [
  M('2026-01-01', 'new', 1000),
  M('2026-02-10', 'expansion', 500),
  M('2026-01-15', 'new', 2000),
  M('2026-02-20', 'churn', -2000),
  M('2026-02-05', 'new', 3000),
  M('2026-01-05', 'new', 1000),
  M('2026-02-12', 'contraction', -400),
  M('2026-03-03', 'churn', -600),
  M('2026-03-20', 'reactivation', 800),
];
const D = (
  customerId: string,
  from: string,
  to: string | null,
  mrr: number,
): CustomerDayIn => ({ customerId, from, to, mrr });
const days: CustomerDayIn[] = [
  D('A', '2026-01-01', '2026-02-10', 1000),
  D('A', '2026-02-10', null, 1500),
  D('B', '2026-01-15', '2026-02-20', 2000),
  D('B', '2026-02-20', null, 0),
  D('C', '2026-02-05', null, 3000),
  D('D', '2026-01-05', '2026-02-12', 1000),
  D('D', '2026-02-12', '2026-03-03', 600),
  D('D', '2026-03-03', '2026-03-20', 0),
  D('D', '2026-03-20', null, 800),
];

const rows = dailyTotals(movements, '2026-03-31');
const daily = new Daily(rows);
const metrics = (from: string, to: string) =>
  windowMetrics(daily, from, to, retention(days, from, to));

describe('PulseMetrics metrics', () => {
  it('adds the movements up into a row for every day', () => {
    assert.equal(rows[0].day, '2026-01-01');
    assert.equal(rows[rows.length - 1].day, '2026-03-31');
    assert.equal(rows.length, 31 + 28 + 31);
    const jan31 = rows.find((r) => r.day === '2026-01-31')!;
    assert.equal(jan31.mrr, 4000);
    assert.equal(jan31.activeCustomers, 3);
    const feb20 = rows.find((r) => r.day === '2026-02-20')!;
    assert.equal(feb20.churnedMrr, 2000);
    assert.equal(feb20.churnedCustomers, 1);
    assert.equal(rows[rows.length - 1].mrr, 5300);
  });

  it('works out February by hand', () => {
    const m = metrics('2026-02-01', '2026-02-28');
    assert.equal(m.mrr, 5100);
    assert.equal(m.arr, 61200);
    assert.equal(m.new_mrr, 3000);
    assert.equal(m.expansion_mrr, 500);
    assert.equal(m.contraction_mrr, 400);
    assert.equal(m.churned_mrr, 2000);
    assert.equal(m.reactivation_mrr, 0);
    assert.equal(m.net_new_mrr, 1100); // 5100 - 4000
    assert.equal(m.active_customers, 3);
    assert.equal(m.new_customers, 1);
    assert.equal(m.arpu, 1700);
    assert.equal(m.customer_churn_rate, 1 / 3);
    assert.equal(m.revenue_churn_rate, 0.6); // (2000 + 400) / 4000
    assert.equal(m.nrr, 0.525); // (1500 + 0 + 600) / (1000 + 2000 + 1000)
    assert.equal(m.grr, 0.4); // (1000 + 0 + 600) / 4000
    assert.equal(m.quick_ratio, 3500 / 2400);
    // 1 churned in the 30 days to Feb 28, of the 3 active on Jan 29: monthly churn 1/3, so LTV = 1700 x 3.
    assert.equal(m.ltv, 5100);
  });

  it('works out March by hand, with a churn and a reactivation', () => {
    const m = metrics('2026-03-01', '2026-03-31');
    assert.equal(m.mrr, 5300);
    assert.equal(m.churned_mrr, 600);
    assert.equal(m.reactivation_mrr, 800);
    assert.equal(m.net_new_mrr, 200);
    assert.equal(m.active_customers, 3);
    assert.equal(m.customer_churn_rate, 1 / 3);
    assert.equal(m.revenue_churn_rate, 600 / 5100);
    assert.equal(m.nrr, 5300 / 5100);
    assert.equal(m.grr, 1);
  });

  it('gives null where it would divide by zero', () => {
    const m = metrics('2025-12-01', '2025-12-31');
    assert.equal(m.mrr, 0);
    assert.equal(m.arpu, null);
    assert.equal(m.customer_churn_rate, null);
    assert.equal(m.nrr, null);
    assert.equal(m.ltv, null);
    assert.equal(m.quick_ratio, null);
  });

  it('cuts a range into periods', () => {
    assert.deepEqual(periods('2026-01-15', '2026-03-10', 'month'), [
      { label: '2026-01-01', from: '2026-01-15', to: '2026-01-31' },
      { label: '2026-02-01', from: '2026-02-01', to: '2026-02-28' },
      { label: '2026-03-01', from: '2026-03-01', to: '2026-03-10' },
    ]);
    assert.equal(periods('2026-01-01', '2026-12-31', 'quarter').length, 4);
    assert.equal(
      periods('2026-03-04', '2026-03-10', 'week')[0].label,
      '2026-03-02',
    ); // a Monday
    assert.deepEqual(previousWindow('2026-02-01', '2026-02-28'), {
      from: '2026-01-04',
      to: '2026-01-31',
    });
  });

  it('works out burn and runway', () => {
    assert.deepEqual(cashRunway(90_000, 120_000), {
      cash: 90_000,
      burn: 10_000,
      runwayMonths: 9,
    });
    assert.deepEqual(cashRunway(120_000, 90_000), {
      cash: 120_000,
      burn: null,
      runwayMonths: null,
    });
  });
});
