---
title: What Is Net New MRR? Formula and Example
description: Net new MRR is how much your monthly recurring revenue really changed. Build one month line by line, learn the formula, and read what each part says.
publish: 2027-02-09T08:08:00-05:00
---

Net new MRR is the change in your monthly recurring revenue over a period, after everything you gained and everything you lost. If MRR was $8,200 on October 31 and $8,393 on November 30, your net new MRR for November is $193.

That's the quick way to get it: end minus start. The slower way, adding up every change that month, gives you the same $193 and tells you why. Since "why" is what you need when deciding what to do next, we'll build it the slow way.

## The formula

**Net new MRR = new + expansion + reactivation - contraction - churned**

- **New:** first-time customers
- **Expansion:** existing customers paying more
- **Reactivation:** former customers who returned
- **Contraction:** existing customers paying less
- **Churned:** customers who stopped paying

You'll also see it written with only new, expansion and churn. That shorter version hides downgrades and comebacks, and somebody has to guess where they went. The five-part form is the one we use in PulseARR, the analytics tool we make.

## November, one line at a time

Imagine a small invoicing app that starts the month with $8,200 in MRR. We made this one up, and its month is an ordinary one. Here's everything that touched its subscriptions:

| Day | What happened | Type | Change | Running MRR |
|---|---|---|---|---|
| Nov 3 | New customer on the $49 plan | New | +$49 | $8,249 |
| Nov 5 | New customer pays $588 for a year | New | +$49 | $8,298 |
| Nov 8 | Upgrade from $49 to $99 | Expansion | +$50 | $8,348 |
| Nov 12 | A $99 customer cancels | Churned | -$99 | $8,249 |
| Nov 15 | Three extra seats at $15 | Expansion | +$45 | $8,294 |
| Nov 18 | Downgrade from $199 to $99 | Contraction | -$100 | $8,194 |
| Nov 21 | A past customer returns at $49 | Reactivation | +$49 | $8,243 |
| Nov 24 | New customer on the $199 plan | New | +$199 | $8,442 |
| Nov 27 | A $49 customer cancels | Churned | -$49 | $8,393 |

Group those nine lines and you get the month in one view:

| Part | Amount |
|---|---|
| New | $297 |
| Expansion | $95 |
| Reactivation | $49 |
| Contraction | -$100 |
| Churned | -$148 |
| **Net new MRR** | **$193** |

And $8,200 + $193 = $8,393, which matches the last line of the ledger. When those two agree, you can trust both.

Look at November 5. The customer paid $588, and $49 went on the ledger. If you'd written down the full payment, net new MRR would be $732, and you'd be planning a party.

## What this month is telling you

"We grew by $193" sounds like a slow month. The parts say something more useful. The app gained $441 and lost $248, so more than half of what it won went straight back out.

One line stands out. The downgrade on November 18 cost $100, more than either cancellation. Nobody would have noticed it in a list of customers who left, because that person is still a customer. Asking them one friendly question could be the best five minutes of the week.

The biggest win was a single $199 customer on November 24. Without them, the month would have ended $6 below where it started. When one customer decides whether you grew, treat the result with care.

## Four months that all end at +$500

This is why a single total isn't enough. Each of these has the same net new MRR:

| Month | New | Expansion | Contraction | Churned | Net |
|---|---|---|---|---|---|
| A | $600 | $0 | $0 | -$100 | $500 |
| B | $2,000 | $100 | -$200 | -$1,400 | $500 |
| C | $100 | $700 | -$50 | -$250 | $500 |
| D | $500 | $0 | $0 | $0 | $500 |

- **Month A** is steady. More of the same will work.
- **Month B** is running hard to stand still. Keeping people would help more than finding them.
- **Month C** lives off existing customers. Lovely, and the supply of new ones needs attention.
- **Month D** is probably a very young company. Losses will come, so enjoy it and don't plan around it.

To compare months like these in one figure, divide the gains by the losses. That's the [SaaS quick ratio](#saas-quick-ratio).

## What it looks like over time

Here are 13 weeks from our demo account, filled with sample data. Gains go up, losses go down, and net new MRR is what's left between them:

{{chart:mrr}}

When you look at a chart like this, check the lower half first. Gains bounce around with campaigns and luck. Losses tend to move slowly, so if they've crept up for three periods in a row, something has changed.

## How to find yours

**From two totals.** Take MRR at the end of this month and subtract MRR at the end of last month. It takes ten seconds and has no detail.

**From Stripe.** If you bill with Stripe, the Billing overview offers a [Customer MRR changes report](https://docs.stripe.com/billing/subscriptions/analytics#downloadable-reports). It lists each upgrade, downgrade, return and cancellation, and you can sort and total it in a spreadsheet. Stripe also adds a line for exchange rate changes when you sell in several currencies, which means its five parts may not add up on their own.

**From a tool.** Several [MRR trackers](#best-mrr-trackers) draw the five parts for you. PulseARR shows them on its Revenue page with the customer behind each change, and on the Channels page it splits new MRR by where people came from.

Whichever you pick, don't switch in the middle of a comparison.

## Setting a target for it

A target for net new MRR has one drawback. You can only influence part of it this month, because some cancellations were decided weeks ago. It helps to set two smaller goals: an amount of new MRR to add, and a limit for how much you're willing to lose. Our guide to [setting a monthly new MRR goal](#mrr-growth-rate) shows the sums.

## FAQs

### What is the difference between new MRR and net new MRR?

New MRR only counts first-time customers. Net new MRR includes them along with upgrades, returns, downgrades and cancellations. In our November example, new is $297 and net new is $193.

### Can net new MRR be negative?

Yes, in any period when losses are larger than gains. One negative month happens to healthy companies. Three in a row deserves your full attention.

### How do you calculate net new MRR growth rate?

Divide net new MRR by the MRR you started with. For our example, $193 ÷ $8,200 is about 2.4% for the month.

### Do price increases count as net new MRR?

They do. When existing customers start paying a higher price, the increase shows up as expansion on the day it applies to each of them.

## Keep a ledger for one month

Try writing this month's changes down as they happen, one line each, the way we did for November. You'll spend two minutes a day on it. By the end you'll know your business better than any dashboard could teach you, and you'll know precisely what you'd want a dashboard to show.
