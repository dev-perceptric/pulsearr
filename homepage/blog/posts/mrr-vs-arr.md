---
title: MRR vs ARR: What's the Difference?
description: MRR is subscription revenue per month and ARR is the same thing per year. See one annual plan worked both ways, and learn when each number helps.
publish: 2027-01-28T07:22:00-05:00
---

MRR and ARR measure the same subscriptions in different units. MRR is what they're worth per month, ARR is what they're worth per year, and for most software companies one is the other times 12.

So if you have $4,000 in MRR, your ARR is $48,000. You can convert between them as easily as you'd convert feet to inches. The interesting parts are which one to use, and the cases where "times 12" gives people the wrong idea.

## The two terms in plain words

**MRR** is monthly recurring revenue: the monthly value of every active subscription.

**ARR** is annual recurring revenue: the yearly value of those same subscriptions, assuming nobody joins, leaves or changes plan.

Here are the formulas:

- MRR = the sum of each subscription's monthly amount
- ARR = MRR × 12

That's how [Stripe defines ARR](https://support.stripe.com/questions/understanding-monthly-recurring-revenue-%28mrr%29), and it's how PulseARR, the tool we make, works it out.

## One annual plan, worked both ways

Say a made-up scheduling app sells two plans. Rosa buys the yearly one for $948. Dion buys the monthly one for $99.

| | Rosa, yearly | Dion, monthly |
|---|---|---|
| Price | $948 a year | $99 a month |
| Cash on day one | $948 | $99 |
| MRR | 948 ÷ 12 = **$79** | **$99** |
| ARR | 79 × 12 = **$948** | 99 × 12 = **$1,188** |

Look at the bottom row. Dion adds more ARR than Rosa, even though Rosa has paid nearly ten times as much so far. That's correct. Rosa's yearly discount makes her worth less per month, and ARR measures the rate at which money is coming in.

It also shows the weak spot. Rosa's $948 is settled for a year. Dion's $1,188 depends on him renewing eleven more times. The metric gives both the same certainty, and real life doesn't. If you're choosing how to treat plans like Rosa's, our [annual plans reference](#annual-plans-mrr) covers the edge cases.

## When to use each one

| If you want to | Use | Why |
|---|---|---|
| See whether this month went well | MRR | A month of changes shows up clearly |
| Judge a price change or a campaign | MRR | You'll want an answer in weeks |
| Talk to investors or compare with funded companies | ARR | It's the unit they think in |
| Plan hiring for the year | ARR, beside your costs | Salaries are yearly too |
| Sell mostly on yearly contracts | ARR | Your customers decide once a year |
| Sell mostly monthly plans under $100 | MRR | Your customers decide every month |

A good rule is to use the unit your customers renew in. If most people can leave any month, MRR keeps you close to what's happening. If most sign for a year, monthly numbers will look quiet for weeks and then jump.

For a founder under about $1 million in ARR, MRR is usually the daily number, and ARR is the line in the pitch deck.

## Where "times 12" can mislead

### A good month gets multiplied

Suppose you launch somewhere big and MRR goes from $2,000 to $3,500 in two weeks. Your ARR is now $42,000. If a third of the new people cancel after their first month, you'd be down to $3,000 in MRR and $36,000 in ARR. Neither figure was wrong on the day. The yearly one sounds more permanent than it was.

### ARR gets read as a forecast

ARR says "at today's rate". It doesn't predict the next twelve months, because it leaves out everyone who'll join and everyone who'll leave. When you share it, adding your churn rate next to it gives a fuller picture.

### One-time money slips in

If you take your best month's payments and multiply by 12, you've worked out a run rate. Setup fees and lifetime deals are in there, and they won't repeat. Start from MRR and that mistake can't happen.

### Companies mean different things

Some businesses only count yearly contracts in ARR and leave monthly customers out. Others include signed contracts that haven't started. Usage-based companies sometimes multiply their latest month of usage. So when another company's ARR impresses you, it's fair to ask what's in it, and it helps to say what's in yours.

## Converting growth rates

It's easy to multiply a monthly growth rate by 12 as well, and that one doesn't work. Growth builds on itself.

If MRR grows 5% a month from $10,000, it isn't 60% higher after a year. It's $10,000 × 1.05 multiplied twelve times, which comes to about $17,959, or roughly 80% more. Churn compounds in the same way. For a monthly target you can work toward, see [how to set a new MRR goal](#mrr-growth-rate).

## Quick reference

| MRR | ARR |
|---|---|
| $1,000 | $12,000 |
| $5,000 | $60,000 |
| $8,334 | $100,008 |
| $10,000 | $120,000 |
| $25,000 | $300,000 |
| $83,334 | $1,000,008 |

The odd-looking rows are the first whole-dollar MRR that gets you past $100,000 and $1 million in ARR. They make friendlier milestones, since a monthly target is easier to picture.

## FAQs

### Is ARR just MRR times 12?

For most SaaS companies, yes. The exception is a company that only counts yearly contracts as ARR, so check the definition before you compare.

### Should a startup report MRR or ARR?

Report the one your readers expect, and keep the other in brackets. "$6,200 MRR ($74,400 ARR)" takes one line and saves everyone the math.

### Is ARR the same as annual revenue?

No. Annual revenue is what you earned over a past year, including one-time sales. ARR is a snapshot of today's subscriptions stretched over twelve months. A fast-growing company can have an ARR well above last year's revenue.

### Does ARR include monthly subscriptions?

Under the common definition it does, multiplied by 12. Some investors prefer to see contracted yearly revenue on its own line, so it can help to show both.

## Pick one and keep the other handy

You only need to calculate MRR carefully once, because ARR follows from it. If you aren't sure of yours yet, start with [what MRR is and what counts](#what-is-mrr), then multiply. You'll have both numbers before your coffee's cold.
