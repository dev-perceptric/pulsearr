---
title: How to Handle Annual Plans, Coupons and Trials in MRR
description: A reference for the awkward MRR cases, from annual plans and coupons to refunds and currencies, each with a rule, a reason and a sum.
publish: 2027-03-05T14:42:00-05:00
---

A customer pays $1,200 for the year. Another has 50% off for three months. A third is on a trial, a fourth is late, and a fifth pays in euros. What does each one add to your MRR today?

With the rules on this page: $100, half their usual price, nothing, their full price for the first 30 days, and whatever their euros were worth on the day their subscription last changed. Below you'll find the reasoning, the sums, and the places where companies choose differently.

MRR (monthly recurring revenue) is what your subscriptions are worth in a month. There's no official standard for it. These are the rules we use in PulseARR, which is our own product, and we'll mention Stripe's where they differ.

## The cheat sheet

| Case | What counts toward MRR | Example |
|---|---|---|
| Annual plan | Price ÷ 12 | $1,200 a year → $100 |
| Two-year plan | Price ÷ 24 | $2,400 → $100 |
| Quarterly plan | Price ÷ 3 | $135 → $45 |
| Weekly plan | Price × 52 ÷ 12 | $15 → $65 |
| Coupon that lasts | The reduced price, until it ends | $50 at 50% off → $25 |
| 100% coupon | Zero, until it ends | $50 → $0 |
| Free trial | Zero, until the paid plan starts | $0 |
| Setup or one-time fee | Zero | $500 → $0 |
| Late payment | Full price for 30 days past due, then zero until paid | $50 → $0 on day 31 |
| Canceled, still inside the paid period | Full price until the last day | $50 |
| Paused | Zero from the end of the paid period | $0 |
| Refund of one payment | No change, if the subscription continues | $50 |
| Sales tax | Zero | $9 tax → $0 |
| Another currency | Converted at that day's rate | €92 at 1.087 → $100 |

Feel free to copy it into your own metrics document. The rest of the page explains the rows that cause arguments.

## Annual plans

Divide the price by 12, and use that amount every month for as long as the plan runs. It doesn't matter that the money came in on one day.

The reason is comparison. If you counted $1,200 in the month of sale, you'd have a record month followed by eleven months with nothing from a customer who's perfectly happy.

### When someone switches from monthly to annual

This one surprises people. A customer pays $50 a month and moves to your $500 annual plan. That's two months free, a common offer.

- Before: $50 in MRR
- After: 500 ÷ 12 = $41.67
- Change: **-$8.33, recorded as contraction**

You've just had a good day. You have $500 in the bank and a customer who has committed for a year, and your MRR went down. The metric is right, because this person does pay you less per month than before.

If you run a campaign to move people to annual plans, expect it and tell your team beforehand. Otherwise somebody will see a wave of downgrades and start worrying.

### When an annual plan isn't renewed

MRR drops by one twelfth of the price on the day the plan ends. Nothing in your MRR warns you that the day is coming, so keep a list of renewal dates for your larger customers.

## Coupons and discounts

The question to ask is whether the customer's regular price is lower for a while. If it is, MRR should be lower too.

### Coupons for several months

Take a $50 plan at 50% off for three months:

| Month | Customer pays | MRR | Recorded as |
|---|---|---|---|
| 1 | $25 | $25 | $25 new |
| 2 | $25 | $25 | No change |
| 3 | $25 | $25 | No change |
| 4 | $50 | $50 | $25 expansion |

The bump in month 4 isn't an upgrade in the usual sense. If you handed out 40 of these codes at launch, you'd see $1,000 of expansion three months later. Make a note of it on the calendar so nobody takes credit.

The alternative is to record $50 from the beginning. That makes launch month look better, and it means anyone who leaves when the coupon ends takes away $50 that you never received.

### Coupons for a single payment

"$10 off your first month" doesn't change the regular price, so many teams keep the full price in MRR. Others subtract it for that month. Stripe lets you [decide for recurring and one-time discounts separately](https://docs.stripe.com/billing/subscriptions/analytics#discounts). Whichever you choose, one-payment coupons cause short bumps, so check how your tool treats them before you read much into a launch month.

### A fixed amount off an annual plan

Take the discount off first, then divide. A $1,200 plan with $240 off every year is $960 ÷ 12 = $80.

## Free trials

Trials are zero. A trial is a person considering you, and you'll only know their answer when it ends.

When the trial turns into a paid plan, MRR begins that day and counts as new. If they leave before paying, nothing happens to MRR, and it isn't churn either.

Two related cases come up often:

- **A paid trial,** such as $1 for the first week. The $1 is a one-time payment, so leave it out and start counting at the regular price.
- **A free plan.** These customers are zero for as long as they stay on it. Moving up to a paid plan counts as new MRR.

## Late and failed payments

Cards fail for dull reasons, like an expiry date or a bank being careful. If you removed people immediately, MRR would flicker all month.

Our rule gives them 30 days after the invoice is due. From day 31 they count as churned, and if they pay after that, they come back as a reactivation.

Here's a $50 customer whose July 1 invoice fails:

- July 1 to July 31: still counts as $50
- August 1: counted as $50 of churn
- August 9: they pay, and $50 returns as reactivation

Stripe works with statuses in place of a day count. A `past_due` subscription stays in MRR until it's canceled or marked `unpaid`, and that depends on your retry settings. It's one of the main reasons for [differences between Stripe's MRR and other tools](#stripe-mrr).

## Cancellations and refunds

**Cancel at the end of the period.** On the 10th, a customer clicks cancel, and their plan runs until the 30th. We keep them in MRR until the 30th, because they're a customer until then. Stripe's help page says it removes them [when the request is made](https://support.stripe.com/questions/understanding-monthly-recurring-revenue-%28mrr%29). The first view matches your customer list. The second warns you sooner.

**Refunds.** If you give back one month as an apology and the subscription carries on, MRR stays where it is. The customer still pays the same price next month. If you refund and cancel, the cancellation is what changes MRR.

## Currencies

Convert each subscription into your main currency. The harder question is when.

We use the rate on the day a customer's MRR changes, and keep it until the next change. That way a quiet customer stays flat on the chart, and growth comes from things customers did.

Converting everything at today's rate is a fair alternative, and it reflects what the money is worth now. Your MRR will then drift with the currency markets, so you'd want a separate line for that effect, as Stripe has.

## Usage-based prices

There are three reasonable approaches:

1. Leave usage out, and only count the fixed fee. It's stable, and too low if usage is most of your income.
2. Use the last invoice. It's recent, and it jumps around. This is ours.
3. Average the last three invoices. It's smoother, and slower to show a change.

If usage is a small part of your revenue, the first is the least trouble. If it's more than about a third, report it on its own line next to MRR.

## Rules of your own? Write them like this

A good rule names the case, the treatment and the reason. Here's one you can adapt:

> Annual plans count as one twelfth of their price per month, after lasting discounts, from the day the plan starts to the day it ends. We do this so that monthly and annual customers can be compared.

Write one for each row in the cheat sheet that applies to you. Date the document, and if you change a rule, recalculate the past year so the chart doesn't show a jump that never happened.

## FAQs

### Do annual plans count toward MRR?

Yes, at one twelfth of the yearly price. A $588 annual plan is $49 of MRR.

### Should MRR include discounts?

We think the discounted price is the right one while the discount lasts, since it's what the customer pays. Some companies report full price, so label yours.

### Are free trials included in MRR?

No. They begin to count when the first paid period starts. You can track trials next to MRR as a hint of what's coming.

### How do I count a lifetime deal?

As zero. It's a single payment with nothing due later. Keep lifetime income in your cash records, and remember that those customers still cost you support.

## Where to go from here

To apply these to a full customer list, follow our [seven steps for calculating MRR from Stripe](#calculate-mrr-stripe). It has a formula with most of these rules built in.

If you'd like a second pair of eyes, connect Stripe to [PulseARR](https://pulsearr.com/pricing/) with read-only access. Each customer's page shows what they count for, so you can hold any row up against this table.
