---
title: How to Build a SaaS Metrics Dashboard
description: Build a SaaS dashboard from ten numbers, in the order to read them, with formulas, a worked example, a layout to copy and a two-minute weekly routine.
publish: 2027-02-18T10:01:00-05:00
---

Most SaaS dashboards fail because they have too much on them. Thirty charts, all equally loud, and nobody can say whether it was a good month.

You need about ten numbers, arranged so that each one answers the question raised by the one before. Did we grow? Why? Will it last? Where did it come from? This guide gives you those ten in reading order, the formula for each, and a layout you can build this afternoon in a spreadsheet.

We make PulseARR, which has a dashboard of this kind built in, so that's where some of our opinions come from. Everything here works without it.

## The ten numbers, in reading order

The example values are from a made-up company, and they all fit together, so you can use them to test your formulas. It began the month with 120 customers and $6,000 in MRR (monthly recurring revenue).

| # | Number | How to work it out | Example |
|---|---|---|---|
| 1 | Net new MRR | MRR at the end - MRR at the start | $410 |
| 2 | MRR | The monthly value of all active subscriptions | $6,410 |
| 3 | New MRR | MRR from first-time customers | $560 |
| 4 | Lost MRR | Cancellations + downgrades | $300 |
| 5 | Customer churn rate | Customers lost ÷ customers at the start | 4.2% |
| 6 | Net revenue retention | What the starting customers pay now ÷ what they paid then | 97.5% |
| 7 | ARPU | MRR ÷ paying customers | $52.11 |
| 8 | Visitors | Different people who came to your website | 3,200 |
| 9 | Visitor to customer rate | New customers ÷ visitors | 0.25% |
| 10 | New MRR by channel | New MRR, split by where people first came from | See below |

Behind those: 8 new customers brought $560, existing customers upgraded by $150, 5 left taking $240, and downgrades cost $60. That's $560 + $150 - $240 - $60 = $410, and 120 + 8 - 5 = 123 customers.

## Why this order?

### First, did we grow? (1 and 2)

Net new MRR comes before MRR on purpose. MRR goes up in most months of a young company's life, so it always feels like good news. The change tells you whether this month was better than the last.

### Then, what moved it? (3 and 4)

Here, $560 came in from new people and $300 went out. Now you know that $150 of upgrades helped as well. If you see net new MRR fall, these two tell you which half to worry about.

### Will it last? (5, 6 and 7)

Churn says how many people are leaving. Net revenue retention says whether those who stay are paying more or less. At 97.5% for the month, this company would shrink without new customers. ARPU, the average per customer, shows whether you're drifting toward smaller or larger ones.

If these terms are new, we have guides to [churn rate](#saas-churn-rate) and [NRR vs GRR](#nrr-vs-grr).

### Where did it come from? (8, 9 and 10)

These connect the money to your marketing. Visitors on their own are easy to celebrate and hard to use. Beside the conversion rate, you can tell whether a slow month had too few visitors or the wrong ones.

Number 10 is the one most dashboards lack, because traffic lives in one tool and payments in another:

| Channel | Visitors | New customers | New MRR |
|---|---|---|---|
| Search | 1,450 | 3 | $190 |
| AI assistants | 190 | 2 | $180 |
| Direct | 820 | 2 | $120 |
| Social | 740 | 1 | $70 |
| **Total** | **3,200** | **8** | **$560** |

With only 8 customers, treat this as a clue for now. Over a quarter it becomes something you can plan from.

## What to leave off

- **Total sign-ups since launch.** It can only go up, so it can't warn you about anything.
- **Likes, followers and impressions.** They're fine in a marketing report. Here they pull attention from the money.
- **LTV, if you have under about 50 customers.** One cancellation can cut it in half, and [we show the math here](#saas-ltv-calculation).
- **Anything nobody has acted on in three months.** Move it to a second tab. You can always bring it back.

## Build it in a spreadsheet

### Step 1: Set up one tab for data

Use one row per month and a column for each raw number: starting MRR, new, expansion, reactivation, contraction, churned, starting customers, new customers, lost customers and visitors. Type these in yourself at first. If that takes more than twenty minutes a month, it's time to automate.

### Step 2: Calculate in a second tab

Keep formulas away from raw numbers, so nobody types over one by accident. With the columns above in A to K, where A is the month and B to K are the ten raw numbers in order, row 2 would use:

```
Net new MRR      =Data!C2+Data!D2+Data!E2-Data!F2-Data!G2
MRR              =Data!B2+Data!C2+Data!D2+Data!E2-Data!F2-Data!G2
Lost MRR         =Data!F2+Data!G2
Customer churn   =Data!J2/Data!H2
ARPU             =(Data!B2+Data!C2+Data!D2+Data!E2-Data!F2-Data!G2)/(Data!H2+Data!I2-Data!J2)
Conversion       =Data!I2/Data!K2
```

If past customers can return, add them to the customer count as well. Net revenue retention is best done from a list of customers, though (starting MRR + expansion - contraction - churned) ÷ starting MRR gets you close.

### Step 3: Lay out the page

Copy this arrangement. Large numbers go at the top, and detail comes as you move down:

| Row | Left | Right |
|---|---|---|
| 1 | Net new MRR, large, with last month beside it | MRR, large, with last month beside it |
| 2 | New MRR and lost MRR as bars for 12 months | Churn rate, NRR and ARPU as three small figures |
| 3 | Visitors and conversion rate | New MRR by channel, as a table |

### Step 4: Put a comparison beside every number

A number alone makes people shrug. "$560, up from $430" starts a conversation. Use the previous period of the same length, because comparing a 31-day month with the first 12 days of the next one will always look bad.

### Step 5: Write the definitions on the page

One line under each number is enough, such as "Lost MRR: cancellations plus downgrades, counts after 30 days unpaid". Someone will ask, and it might be you.

## Build it or buy it?

| You have | Go with |
|---|---|
| Fewer than 30 customers | The spreadsheet, filled in by hand |
| Stripe Billing, and no need for traffic | Stripe's own reports, which are included |
| Several sources, such as ads, a CRM and billing | A dashboard tool, from our list of [SaaS metrics dashboards](#best-saas-metrics-dashboards) |
| Stripe, and a wish to see channels too | PulseARR, which has all ten |

PulseARR calculates these from read-only Stripe access and a small script on your website. It won't bring in ad spend, support tickets or product usage, so if your dashboard needs those, choose something broader.

## A routine that takes two minutes

Pick one day a week. Look at number 1. If it's better than last time, glance at 3 to see why, and close the tab. If it's worse, read 3 and 4, find the half that moved, and open the list of customers behind it. Look at 5 to 10 once a month, since they change too slowly to be interesting every week.

Write one sentence about what you saw. After a year you'll have 52 of them, and they'll be worth more than the charts.

## FAQs

### What should a SaaS dashboard include?

MRR and how it changed, new and lost MRR, churn, retention, average revenue per customer, traffic, conversion and revenue by channel. Ten numbers cover all of that.

### How often should a SaaS dashboard update?

Daily is plenty for most teams. Live numbers are fun on launch day, and they tempt people to react to noise on all the others.

### What is the most important SaaS metric?

If we had to choose one, net new MRR. It's the only one that moves whenever something good or bad happens to your revenue.

### Can I build a SaaS dashboard for free?

Yes, with a spreadsheet and Stripe's downloads. Your cost is the time to fill it in each month.

## Your first version can be ugly

Start with just the first four numbers today, and add one each week. If you'd like to see all ten in place before you begin, our [sample workspace](https://app.pulsearr.com/demo) is open to anyone, and you're welcome to borrow its layout.
