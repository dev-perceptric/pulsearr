---
title: How to Calculate MRR From Stripe, Step by Step
description: Calculate MRR from your Stripe subscriptions in seven steps, with a spreadsheet formula you can copy and ten hand-checked rows that cover the awkward cases.
publish: 2027-01-14T16:28:00-05:00
---

Open a spreadsheet, give each active Stripe subscription one row, turn its price into a monthly amount, and add up the column. That total is your MRR, or monthly recurring revenue: what your subscriptions are worth in a normal month.

The adding is easy. The work is in deciding what to do with yearly plans, coupons, trials and the customer whose card failed three weeks ago. This guide takes those one at a time, then runs ten made-up subscriptions through the same rules so you can check your sheet against ours.

The rules below are the ones we use in PulseARR, which we make. Stripe has its own set, and we'll point out where the two differ. Neither is wrong. What matters is that you choose one and keep it.

## Before you start: which Stripe number not to use

It's tempting to take the payments total from your Stripe home page and call it MRR. Payments tell you what reached your account. MRR tells you what your subscriptions promise each month.

A customer who pays $290 for a year puts $290 into this month's payments and nothing into the next eleven. If you count that as MRR, you'll have a wonderful March and a worrying April, and nothing about your business will have changed.

## Step 1: List every subscription

Make one row per subscription, and give each row these columns:

| Column | What goes in it |
|---|---|
| A. Customer | A name or ID |
| B. Status | active, trialing, past_due, canceled |
| C. Price | The amount for one billing period, before discounts |
| D. Quantity | Seats, or 1 |
| E. Interval | month, quarter, year or week |
| F. Discount | A share, such as 0.2 for 20% off |
| G. Rate | 1 for your own currency, or the exchange rate |
| H. Days late | Days since the oldest unpaid invoice was due, or 0 |
| I. MRR | The formula in step 7 |

Under Subscriptions in the Stripe Dashboard you can see who's active and what they pay. If you have fewer than 50 customers, typing the rows in takes an evening and teaches you more about your billing than any report.

Use a subscription's price, and leave out anything charged once. Setup fees, one-off invoices and consulting hours are good income, and they won't repeat next month.

## Step 2: Turn each price into a month

Multiply each price by the factor for its billing period:

| Billed every | Multiply by | $120 becomes |
|---|---|---|
| Month | 1 | $120.00 |
| Quarter | 1/3 | $40.00 |
| Six months | 1/6 | $20.00 |
| Year | 1/12 | $10.00 |
| Week | 52/12 | $520.00 |

Weekly plans are the ones people get wrong. A month isn't four weeks long, so multiplying by 4 leaves out about a month of revenue each year.

## Step 3: Multiply by seats

A $29 plan with four seats is $116 of MRR. If your plan has price tiers, work out the total for that many seats first, and put the result in the price column with a quantity of 1. That way the formula doesn't need to know about tiers.

## Step 4: Take off discounts that last

If a coupon lowers the price for several months or forever, the customer really is paying less, so their MRR should be lower too. When the coupon ends, MRR goes back up, and you'll see that as growth from an existing customer.

In Stripe's own reports, [you choose whether recurring and one-time discounts are subtracted](https://docs.stripe.com/billing/subscriptions/analytics#discounts). Permanent ones always are.

## Step 5: Set trials to zero

Someone on a free trial may become a customer, and they haven't yet. Count them from the day the trial ends and the paid plan begins. It can help to keep a separate count of trials, so you can see what might be on its way.

## Step 6: Decide when a late payment stops counting

Cards expire, and plenty of late payments get paid within days. Removing a customer on day one would make your MRR jump around for no reason. Keeping them forever would fill it with people who've gone.

We stop counting once an invoice is more than 30 days past due, and start again on the day it's paid. Stripe takes a different route: its MRR includes `past_due` subscriptions and drops them when they're canceled or marked `unpaid`. How long that takes depends on your retry settings.

## Step 7: Add the formula

With the columns above, and your first subscription in row 2, this goes in I2. It works in Google Sheets and Excel:

```
=IF(OR(B2="trialing", B2="canceled", H2>30), 0,
  C2 * D2 * (1-F2) * G2 *
  IF(E2="year", 1/12, IF(E2="quarter", 1/3, IF(E2="week", 52/12, 1))))
```

Copy it down, then add up column I. Keep the cents while you work and round the total at the end, since rounding each row can leave you a little off.

## Ten subscriptions, worked out

Here's a made-up note-taking app with a $29 monthly plan. Each customer tests one rule:

| Customer | What they have | The math | MRR |
|---|---|---|---|
| Ines | $29 a month | 29 | $29.00 |
| Bo | $290 a year | 290 ÷ 12 | $24.17 |
| Lark Studio | $29 a month, 4 seats | 29 × 4 | $116.00 |
| Theo | $29 a month, 20% off forever | 29 × 0.8 | $23.20 |
| Wren | Free trial | 0 | $0.00 |
| Pim | $29 a month, plus $199 setup | 29 | $29.00 |
| Anouk | €79 a month at 1.10 | 79 × 1.10 | $86.90 |
| Gus | $29 a month, 12 days late | 29 | $29.00 |
| Hale | $29 a month, 45 days late | 0 | $0.00 |
| Juno | $9 a week | 9 × 52 ÷ 12 | $39.00 |
| **Total** | | | **$376.27** |

Try typing these into your own sheet before you add real customers. If you get $376.27, your formula works, and any surprise later comes from the data.

Notice Gus and Hale. They have the same plan and the same problem, and only the number of days separates them. That's why it's worth writing your rule down: in six months you won't remember why one of them counted.

## How to check your answer against Stripe

On the Billing overview page, Stripe offers a download called [MRR per subscriber per month](https://docs.stripe.com/billing/subscriptions/analytics#downloadable-reports). Put it next to your sheet and compare customer by customer. Checking totals alone can fool you, because two mistakes in opposite directions cancel out.

When a row doesn't match, look at these first:

1. Is there a coupon on it?
2. Is the customer late?
3. Did they ask to cancel at the end of the period?
4. Is part of the plan billed by usage?

We cover each of those in [why Stripe MRR doesn't match your other tools](#stripe-mrr). If your question is about a yearly plan or an unusual coupon, the [annual plans, coupons and trials reference](#annual-plans-mrr) has more cases.

## When to stop doing it by hand

A spreadsheet is fine while you can name your customers. It gets tiring once people upgrade in the middle of a month, because you then need yesterday's version of every row to see what changed.

Stripe's own reports are included with Stripe Billing, so they're a natural next step. PulseARR reads the same subscriptions with read-only access, applies the rules above, and adds the channel each customer came from. Our list of [MRR trackers](#best-mrr-trackers) has free options as well.

## FAQs

### Does Stripe calculate MRR for you?

Yes, if you use Stripe Billing for subscriptions. You'll find it on the Billing overview page, along with churn and subscriber numbers.

### Should I subtract Stripe fees from MRR?

No. MRR is measured before payment fees, in the same way a shop's sales are counted before the card company's cut. Put fees with your costs, where they'll show up in your margin.

### Does sales tax count toward MRR?

It doesn't, because you're collecting it for someone else. Use the price before tax in your sheet. Stripe leaves tax out of its MRR too.

### How often should I recalculate MRR?

Once a month is enough for a spreadsheet, always on the same day. The last day of the month works well, because you can compare it with Stripe's month-end report.

## Keep the rules next to the number

Write your seven rules in a second tab of the same file. When a co-founder or an accountant asks how you got the total, you'll have a full answer ready, and next month's number will mean the same thing as this one.

If you'd like to see these rules applied to a few hundred sample customers, the Revenue page in our [live demo](https://app.pulsearr.com/demo) lists the people behind each change. You don't need an account.
