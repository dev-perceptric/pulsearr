---
title: What Is New MRR per Visitor, and How Do You Use It?
description: New MRR per visitor is new monthly revenue divided by visitors. Get the formula, a worked example and a way to turn it into the most you'd pay per click.
publish: 2027-01-26T19:11:00-05:00
---

**New MRR per visitor = new MRR ÷ visitors, for the same channel and the same period.**

If 400 people came from a newsletter last month and the ones who became customers pay you $120 a month in total, that newsletter is worth $0.30 of new MRR per visitor. MRR is monthly recurring revenue, the amount your subscriptions bring in each month.

It's a small piece of division, and it answers a question that visitor counts and conversion rates can't answer alone: if I could get 100 more people like these, what would they probably be worth? This guide shows how to work it out, how to turn it into a limit for what you pay per click, and when to ignore it.

## How it differs from revenue per visitor

Online stores have used **revenue per visitor** for years. They divide sales by visitors, and since most purchases are one-time, the number means roughly what it says.

Subscriptions make that trickier. Suppose two visitors buy from you in the same week. One pays $29 for a month, and the other pays $290 for a year. Plain revenue per visitor treats the second as ten times better. In MRR, the yearly customer counts as $24.17 a month, because that's $290 divided by 12, and the two look about as similar as they really are.

So for a SaaS, the "new MRR" version is the fairer one. It leaves out one-time fees, and it doesn't jump when somebody happens to choose annual billing.

## A worked example

These numbers come from the sample data in the demo account of PulseARR, which is our product. It's one month for a pretend company with 12,545 visitors and $4,689 in new MRR.

| Source | Visitors | New customers | New MRR | New MRR per visitor |
|---|---|---|---|---|
| ChatGPT | 607 | 11 | $1,289 | $2.12 |
| Perplexity | 142 | 2 | $298 | $2.10 |
| Product Hunt | 1,529 | 8 | $442 | $0.29 |
| Direct | 2,075 | 9 | $591 | $0.28 |
| Google | 3,925 | 14 | $1,036 | $0.26 |
| X | 2,082 | 6 | $294 | $0.14 |
| **All sources** | **12,545** | | **$4,689** | **$0.37** |

The last row includes smaller sources that aren't listed above it, so the rows don't add up to it.

The average, $0.37, is your yardstick. Anything well above it sends you unusually good visitors. Here, one visitor from ChatGPT brings about as much new MRR as eight from Google.

## Why one channel earns more per visitor

The number has two parts hiding inside it, and separating them tells you what to do next:

**New MRR per visitor = share of visitors who buy × what each new customer pays**

For the two sources above:

- **ChatGPT:** 11 of 607 visitors bought, which is 1.81%. Each pays about $117 a month.
- **Google:** 14 of 3,925 bought, which is 0.36%. Each pays $74 a month.

ChatGPT wins on both. Its visitors buy about five times as often, and they pick bigger plans. If it had only won on the first, you might suspect it sends people who are ready to buy. If only on the second, you'd guess it reaches larger teams.

That split is useful for a channel that disappoints you as well. A low share of buyers points to the wrong audience or the wrong landing page. A healthy share of buyers on tiny plans points to your pricing, or to an audience of hobbyists.

## Turn it into a limit for your ads

This is where the metric starts to pay for itself. Say you're thinking about an ad and you'd like to know the most you can pay for a click.

1. **Take the new MRR per visitor** of the most similar channel you have. We'll say $0.50.
2. **Multiply by your gross margin,** the share left after the direct costs of serving customers. At 80%, that's $0.40 a month.
3. **Multiply by the number of months you're willing to wait** to earn the money back. For six months, that's $2.40.

So at $2.40 a click, you'd break even after six months. At $1 a click you'd be fine, and at $6 you'd need over a year, which many small companies can't afford to wait.

| New MRR per visitor | Most to pay per click, earning it back in 3 months | In 6 months | In 12 months |
|---|---|---|---|
| $0.10 | $0.24 | $0.48 | $0.96 |
| $0.25 | $0.60 | $1.20 | $2.40 |
| $0.50 | $1.20 | $2.40 | $4.80 |
| $1.00 | $2.40 | $4.80 | $9.60 |

The table assumes an 80% margin and that customers stay at least as long as the column says. If many of yours leave in the second month, use the three-month column, or look at [which channels bring customers who stay](#ltv-by-channel) first.

One caution: cold ad clicks usually do worse than visitors who found you on their own. Start with half of what the table says and let the first results correct you.

## When not to trust it

**With very few customers.** Look at Perplexity again. It scores $2.10, and that rests on two people. If one of them hadn't bought, it would be around $1.05, and if neither had, zero. Try this before you act on any row: remove one customer and see whether your conclusion survives. ChatGPT with 10 customers instead of 11 would still be far ahead of everyone.

**With young traffic.** Visitors who arrived last week haven't had time to decide. A channel you launched recently will look poor until one full buying cycle has passed.

**With mixed audiences.** Google sends people who searched for your name and people who wanted an answer to a general question. Blending them gives you an average that describes neither. Where you can, look at the first page people landed on as well.

**As your only number.** A channel can be excellent per visitor and too small to matter. Perplexity's 142 visitors brought $298, and Google's ordinary ones brought $1,036. Keep total new MRR next to it, so you can see quality and size together.

## What to do with each combination

| | Few visitors | Many visitors |
|---|---|---|
| **High MRR per visitor** | Your best chance to grow. Find out how to get more of these people. | Protect it, and check it every month. |
| **Low MRR per visitor** | Leave it alone for now. | Look at the landing page and the promise that brought people there. |

Most of the value is in the top left box. Those channels are easy to miss because they never appear at the top of a traffic report. We tell a longer version of that story in [why your busiest channel may not be your best one](#traffic-quality).

## FAQs

### What is a good new MRR per visitor?

There isn't a figure that fits everyone, because it depends on your price. A $500 product with 0.3% of visitors buying earns $1.50, and a $15 product with 1% buying earns $0.15. Compare your channels with your own average instead.

### Should I count visitors or sessions?

Visitors. One person often comes back three or four times before paying, and counting each visit would push the number down for exactly the channels that make people think it over.

### Does new MRR per visitor include upgrades and cancellations?

No. It covers what new customers started paying. Upgrades and cancellations tell you how things went afterwards, so track those separately.

### How often should I calculate it?

Once a month works well, or once a quarter if you get fewer than about 20 new customers a month. Use the same length of time for every channel you compare.

## Work out your own average

Take last month's new MRR, divide it by last month's visitors, and write the result on a sticky note. From then on, every channel, ad and sponsorship has something to beat.

PulseARR calculates it for each source and campaign from your Stripe data. You can look through the sample numbers in the [live demo](https://app.pulsearr.com/demo), or see [what it costs](https://pulsearr.com/pricing/).
