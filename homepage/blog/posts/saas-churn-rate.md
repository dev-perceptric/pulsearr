---
title: How to Calculate SaaS Churn Rate
description: Calculate customer churn and revenue churn from the same month of data, see why they disagree, and learn which of the three common formulas to use.
publish: 2027-01-30T19:58:00-05:00
---

Ten of your 200 customers left last month. Is your churn 5%, 7.1% or 4.4%?

All three can be right. Churn rate is the share of your business you lost in a period, and the answer depends on whether you count people or dollars, and on what you divide by. Here are the two formulas you'll use most:

- **Customer churn rate** = customers lost ÷ customers at the start
- **Revenue churn rate** = MRR lost ÷ MRR at the start

MRR means monthly recurring revenue. Below, we'll run both on one made-up month, find out where 4.4% comes from, and talk about what to do with the result.

## One month of data

This company has three plans. Here's how it looked on the morning of the first:

| Plan | Customers | Price a month | MRR |
|---|---|---|---|
| Basic | 150 | $40 | $6,000 |
| Plus | 40 | $100 | $4,000 |
| Studio | 10 | $400 | $4,000 |
| **Total** | **200** | | **$14,000** |

During the month:

- 9 Basic customers canceled.
- 1 Studio customer canceled.
- 4 Plus customers moved down to Basic.
- 25 new customers joined.

## Customer churn, step by step

Count everyone who stopped paying altogether. That's 9 + 1 = 10. The four who moved to a cheaper plan are still customers, so leave them out.

Then divide by the customers you had at the start: 10 ÷ 200 = **5.0%**.

One detail trips people up. Use the starting count, before the 25 new people arrived. If you divide by the 215 you finished with, a great sales month makes your churn look better, even though the same number of people walked out.

## Revenue churn, step by step

Now add up the money those same events took away.

| What happened | MRR lost |
|---|---|
| 9 Basic customers left | 9 × $40 = $360 |
| 1 Studio customer left | 1 × $400 = $400 |
| 4 moved from Plus to Basic | 4 × $60 = $240 |
| **Total** | **$1,000** |

Divide by the starting MRR: $1,000 ÷ $14,000 = **7.1%**.

So this company lost 5% of its customers and 7.1% of its revenue. One Studio customer is a tiny part of the headcount and did more damage than all nine Basic customers together.

Should the downgrades count? We think so, and that's how PulseARR, our own tool, works out revenue churn: canceled MRR plus reductions, over MRR at the start. Some companies count only full cancellations. On that basis the answer here is $760 ÷ $14,000, or 5.4%. If you're comparing your figure with someone else's, ask which one they mean.

## What the gap between them tells you

The two rates become useful side by side:

| What you see | What it usually means | Where to look first |
|---|---|---|
| Revenue churn is higher | Your bigger customers are leaving or shrinking | Call the largest ones who left |
| Customer churn is higher | Small customers are leaving, and larger ones stay | Check whether the entry plan attracts the wrong people |
| Both are about the same | Losses are spread evenly | Look at how long people stayed before leaving |

In our example the first row applies. A phone call to one Studio customer is probably worth more this week than a survey to nine Basic ones.

## Where the third answer comes from

Stripe's billing reports divide in another way. They take customers who left in the last 30 days and divide by [active subscribers 30 days ago plus new subscribers since](https://docs.stripe.com/billing/subscriptions/analytics). For this company that's 10 ÷ (200 + 25) = **4.4%**.

There's a fair reason to do it like that: some of the people who left may have joined the same month, so they belong in the group being measured. The cost is that fast growth pulls the rate down.

Neither method is more accurate. They answer slightly different questions, so pick one and keep it for every month you compare.

## Turning a monthly rate into a yearly one

Multiplying by 12 is the natural thing to try, and it overstates the loss. If you lose 5% every month, each month's 5% comes from a smaller group.

The formula is: **yearly churn = 1 - (1 - monthly churn)^12**

At 5% a month, that's 1 - 0.95^12, or about **46%**. In other words, of 100 customers today, around 54 would be here in a year. In a spreadsheet, type `=1-(1-0.05)^12`.

This is why small changes matter so much. Here's the same math for other rates:

| Monthly churn | Lost in a year |
|---|---|
| 1% | 11% |
| 2% | 22% |
| 3% | 31% |
| 5% | 46% |
| 8% | 63% |

## What counts as a good churn rate?

You'll find plenty of benchmarks, and it's worth being careful with them. A $15 tool for freelancers and a $2,000 tool for hospitals live in separate worlds, and many published averages don't say how churn was calculated.

Your own history is a better yardstick. Ask whether the last three months were better than the three before. Then use the table above to ask whether you could live with the yearly figure. If losing 46% of your customers means you'd need to replace nearly half your business each year before growing at all, you have your answer.

## Small numbers need patience

With 20 customers, one person leaving is 5% churn and two is 10%. That's a coin flip more than a trend. Until you have around 100 customers, try these:

- **Use a three-month average.** Add up the customers lost over three months, and divide by the sum of the three starting counts.
- **Write down names and reasons.** Eight real conversations beat a decimal point.
- **Watch the count.** "Three people left" is clearer than "churn rose 50%".

## Two more questions worth asking

Once you have the rate, the useful part is finding out who's behind it.

**When do people leave?** If most go in the first 60 days, they probably never got started with your product. If they go after a year, they may have outgrown it. A [cohort analysis with Stripe data](#stripe-cohort-analysis) shows you the timing.

**Where did they come from?** Customers from one campaign can leave at twice the rate of everyone else, and an overall average hides it. We wrote a separate guide to [finding the channels that bring customers who churn](#churn-by-acquisition-channel).

If failed cards are a large share of your losses, you'll want a tool that chases payments. PulseARR doesn't do that, and our list of [churn management software](#best-churn-management-software) has several that do.

## FAQs

### What is the formula for churn rate?

Divide the customers you lost in a period by the customers you had when it started, then multiply by 100 for a percentage. For revenue churn, use MRR in place of customers.

### Do free trials count as churn?

No. Someone who never paid can't churn, so track them as trials that didn't convert. Mixing the two makes your product look far leakier than it is.

### Is a downgrade churn?

It isn't customer churn, because the person still pays you. It does reduce revenue, so many teams include it in revenue churn. Say which way you count it.

### Can churn be negative?

Customer churn can't be. Net revenue churn can, when upgrades from existing customers add more than you lose. It's the same idea as net revenue retention above 100%.

## Start with last month

Write four numbers on a sticky note: customers at the start, customers lost, MRR at the start, MRR lost. That's two divisions and you're done. Do it again on the same day next month, and you'll have the start of a trend you can trust.

To see both rates charted with the names behind them, open Revenue in [PulseARR's sample workspace](https://app.pulsearr.com/demo).
