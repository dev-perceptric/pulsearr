---
title: How to Set a Monthly New MRR Goal
description: Turn a growth target into a new MRR goal, then into customers and visitors you can plan for. Includes the formulas, a worked example and a template.
publish: 2027-03-09T14:13:00-05:00
---

"Let's grow 6% this month" is a wish. "We need 11 new customers, which means about 2,000 visitors" is something you can work on tomorrow morning.

Getting from one to the other takes four small sums. You start with the growth you want, add back what you expect to lose, and then divide by what a customer pays and by how often visitors become customers. By the end you'll know whether your goal is realistic before the month starts, which beats finding out on the 30th.

We'll go through it with a made-up company. MRR is monthly recurring revenue, and new MRR is the part that comes from first-time customers.

## First, the growth rate

**MRR growth rate = (MRR at the end - MRR at the start) ÷ MRR at the start**

If MRR went from $5,000 to $5,300, that's $300 ÷ $5,000 = 6%.

Over several months, use the compound rate, because each month builds on the last. If MRR went from $5,000 to $7,200 in six months, the average monthly growth is:

`=(7200/5000)^(1/6)-1`

That's 6.3% a month. Dividing the total 44% by 6 would give 7.3%, which overstates your pace.

## From growth to new MRR

Our company has $5,000 in MRR and wants to grow 6%, or $300. It can't just find $300 of new customers, because some of today's revenue will leave.

Look at the last three months for typical losses and upgrades. Say they're these:

| Step | Amount |
|---|---|
| Growth you want (6% of $5,000) | $300 |
| + Cancellations you expect (3.5%) | $175 |
| + Downgrades you expect | $25 |
| - Upgrades you expect | -$60 |
| **New MRR you need** | **$440** |

So the goal is $440. If the team had aimed for $300 and hit it, they'd have grown by $160, or 3.2%, and wondered why.

This step is the one people leave out, and it grows with you. At $50,000 in MRR with the same habits, cancellations alone would be $1,750 a month before you've grown at all.

## From new MRR to customers

Divide by what a typical new customer pays. Use recent new customers for this, since your older ones may be on prices you no longer offer.

$440 ÷ $40 = **11 customers**

Round up, always. Nobody sends you 0.4 of a customer.

## From customers to visitors

Now divide by your conversion rate, meaning the share of visitors who become paying customers. To find it, divide last quarter's new customers by last quarter's visitors.

At 0.55%, that's 11 ÷ 0.0055 = **2,000 visitors**.

Small changes in that rate move the answer a lot:

| Visitors who become customers | Visitors needed for 11 customers |
|---|---|
| 0.30% | 3,667 |
| 0.55% | 2,000 |
| 0.80% | 1,375 |

And so does what each customer pays:

| New MRR per customer | Customers for $440 | Visitors at 0.55% |
|---|---|---|
| $20 | 22 | 4,000 |
| $40 | 11 | 2,000 |
| $60 | 8 | about 1,460 |

Now you have choices. If you normally get 1,200 visitors a month, finding 800 more by next month is a big ask. Improving the pricing page, or nudging people toward a larger plan, might get you there sooner.

## Is the goal realistic?

Compare the visitors you need with the visitors you have:

- **Within about 20% of normal:** good goal. A solid month with one extra campaign can do it.
- **Up to double:** possible with something specific, such as a launch or a partnership. Name it now, or lower the goal.
- **More than double:** it's a dream for later in the year. Set a smaller step, so your team doesn't start each month already behind.

A goal you reach about two months in three tends to work well. Hit it every time, and it isn't asking much of you. Miss it every time, and people stop looking.

There's a delay to think about as well. If people usually take two weeks to buy, visitors who arrive on the 25th will count for next month. Front-load your campaigns, or measure over any 30 days in place of a calendar month.

## Split it by channel

"2,000 visitors" is still vague. Your channels convert at different rates, so plan each one on its own.

This split uses our example's own history:

| Channel | Visitors planned | Conversion | Customers |
|---|---|---|---|
| Search | 1,000 | 0.5% | 5 |
| Newsletter swap | 250 | 1.6% | 4 |
| Social | 750 | 0.27% | 2 |
| **Total** | **2,000** | **0.55%** | **11** |

The newsletter swap is the smallest row for visitors and brings more than a third of the customers. If you have one free afternoon, you know where to spend it.

You'll need to know which channel each customer came from for this. An [attribution setup](#what-is-revenue-attribution) or a question on your sign-up form can tell you.

## A template to copy

Put this in a spreadsheet, and change the values in column B:

| | A | B |
|---|---|---|
| 1 | Starting MRR | 5000 |
| 2 | Growth you want | 6% |
| 3 | Expected churn | 3.5% |
| 4 | Expected downgrades | 25 |
| 5 | Expected upgrades | 60 |
| 6 | New MRR per new customer | 40 |
| 7 | Visitor to customer rate | 0.55% |
| 8 | **New MRR goal** | `=B1*B2+B1*B3+B4-B5` |
| 9 | **Customers needed** | `=ROUNDUP(B8/B6,0)` |
| 10 | **Visitors needed** | `=ROUNDUP(B9/B7,0)` |

Fill it in on the last day of each month. It takes five minutes once you know where your numbers live.

## Check in halfway

On day 15, compare where you are with where you'd expect to be. Half the goal is a rough guide, though few months arrive evenly.

If you're behind, go back to the chain and see which link is weak:

- Fewer visitors than planned? Look at the channel that's short.
- Plenty of visitors and few customers? Look at the pricing page and sign-up.
- Enough customers and too little MRR? They're choosing smaller plans.

Each has its own fix, and that's the real benefit of breaking the goal down.

## Tracking it in PulseARR

PulseARR, which we make, has a place for this goal. On the Overview, an owner or admin can set an amount of new MRR to reach in any 30 days, and a bar shows how much is in and how much is left. Because it's a rolling 30 days, there's no reset on the 1st.

The same page lists visitors, new customers and new MRR for each channel, so you can see which row of your plan is behind. It doesn't set the goal for you or forecast the month, so you'll still want the template. A note on a wall works too, if everyone walks past it.

## FAQs

### What is a good MRR growth rate?

It depends on size and funding. A tiny company can double in a month with three sales, and a large one might be thrilled with 3%. Compare with your own last six months, and watch whether the pace is holding.

### How do I calculate MRR growth rate?

Subtract the starting MRR from the ending MRR, and divide by the starting MRR. From $5,000 to $5,300 is 6%.

### Should my goal be new MRR or net new MRR?

Use new MRR for marketing, since it's the part marketing can change this month. Use [net new MRR](#net-new-mrr) for the company, because it includes what you lost.

### What is 6% monthly growth over a year?

About 101%. $5,000 growing 6% a month reaches roughly $10,060 after twelve months, because each month's growth adds to the next.

## Set yours before the month starts

Fill in the ten rows, look at the visitor number, and ask whether you believe it. If you don't, change the goal now while it's free to do so.

For a feel of how the 30-day bar looks in use, there's one on the Overview in [our demo](https://app.pulsearr.com/demo): $4,689 of a $6,000 goal, with $1,311 to go.
