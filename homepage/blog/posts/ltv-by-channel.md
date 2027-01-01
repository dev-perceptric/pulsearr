---
title: How to Compare Customer LTV by Marketing Channel
description: Compare LTV by channel without shaky forecasts. Follow each channel's customers for a fixed number of months and see who stays, with a worked table.
publish: 2027-02-03T17:04:00-05:00
---

Two channels each brought you 20 customers last winter, all on the same $49 plan. In January they looked identical. By July, 17 customers from the first channel are still paying, and 6 from the second. If you had split your budget evenly between them all that time, half of it would have gone into a leaky bucket.

Comparing lifetime value by channel is how you catch this. Lifetime value, or LTV, is the total you expect a customer to pay you before they leave. The safest way to compare it between channels is to skip the forecasting and add up what each channel's customers paid in their first three, six or twelve months. This guide shows you how.

## Why the usual LTV formula struggles here

The common formula is easy to remember:

**LTV = average monthly revenue per customer ÷ monthly churn rate**

Churn is the share of customers who leave in a month. With $50 a customer and 5% churn, LTV is $1,000. For a whole company with a few hundred customers, that's a useful estimate, and we explain it in [how to calculate LTV](#saas-ltv-calculation).

Cut the same company into six channels, and it starts to wobble. Imagine a channel with 15 customers:

- If nobody left last month, churn is 0%, and the formula says LTV is endless.
- If one person left, churn is 6.7%, and LTV is $750.
- If two left, it's 13.3%, and LTV is $375.

One person's decision halved the answer. The channel didn't change, and your report would say that it did.

There's a second trouble. New customers tend to leave at a higher rate than old ones. A channel you started in spring has only new customers, so its churn looks worse than it'll turn out to be.

## The fixed-window method

Instead of predicting a lifetime, measure a piece of it. Pick a window, such as six months, and follow these steps:

1. **List every customer who started at least six months ago,** with the channel of their first visit. Leave out newer ones, because they haven't had six months yet and would drag their channel down unfairly.
2. **Write what each one paid per month, for their first six months.** When someone has left, write zero.
3. **Add it all up for each channel.**
4. **Divide by the number of customers who started,** including those who left.

The result is what one customer from that channel was worth in six months. There's no forecast in it, so nobody can argue with it.

## A worked example

Here's a made-up scheduling app, looking at three channels. The numbers show how many of the original customers were paying in each month.

| Channel | Started | Month 1 | 2 | 3 | 4 | 5 | 6 | Price each |
|---|---|---|---|---|---|---|---|---|
| Google search | 20 | 20 | 19 | 18 | 18 | 17 | 17 | $40 |
| Launch week | 30 | 30 | 22 | 17 | 13 | 11 | 9 | $50 |
| Partner's website | 8 | 8 | 8 | 8 | 7 | 7 | 7 | $90 |

Add up each row's months and multiply by the price, and you get this:

| Channel | Still paying in month 6 | Collected in 6 months | Worth per customer |
|---|---|---|---|
| Google search | 85% | $4,360 | $218 |
| Launch week | 30% | $5,100 | $170 |
| Partner's website | 88% | $4,050 | $506 |

For Google, that's 109 customer-months at $40, divided by 20 people.

In the first month, launch week was the star. It brought $1,500 in new MRR, against $800 from Google and $720 from the partner. Six months on, it's the weakest per customer, and its current MRR has dropped to $450. Google's is $680, and the partner's is $630.

The partner is the real find. With only eight customers, you'd want to see a few more before betting on it. Still, each one is worth more than twice a Google customer, and that's a good reason to go and look for a second partner.

## Which window should you use?

| Window | Tells you | Use it when |
|---|---|---|
| 1 month | Whether people regret buying | You've been selling for under six months |
| 3 months | Whether the product became a habit | You need an answer this quarter |
| 6 months | How well the channel fits | You have half a year of customers |
| 12 months | Close to real value, including yearly renewals | You've been running for two years or more |

Three months is a good place to begin for most young companies. It's long enough for the early leavers to go, and short enough that you have customers to measure.

Annual plans need some care. Someone who paid for a year can't leave in month three, so they'll look loyal in every short window. Either count them separately or wait for month 13 before drawing conclusions about them.

## Put the cost beside it

What a customer is worth only becomes a decision once you know what they cost. Suppose the partner takes $150 for each customer it sends, and the launch cost you $600 in design and giveaways, or $20 a customer.

- **Partner:** $506 in six months, minus $150, leaves $356 per customer.
- **Launch week:** $170 minus $20 leaves $150 per customer.

So the partner is better even with its fee, and the launch wasn't a waste. It was a cheap way to win nine lasting customers. That's a fair thing to do once a year, and a shaky thing to build a plan on.

Both figures are before your own costs of serving people. If those are large, multiply revenue by your gross margin first.

## Why customers from some channels leave sooner

When you find a weak channel, try to learn why before you switch it off. The usual reasons are fixable:

- **The offer attracted the wrong moment.** A 50% launch discount brings people who like discounts. When the price goes up, they go.
- **The message promised something else.** Read the ad or post that brought them, then your welcome email. If a stranger would think they're about two products, you've found it.
- **They're a different kind of customer.** Solo users often cancel between projects, and teams rarely do. If one channel sends mostly solo users, it may need a cheaper plan instead of more budget.

Cancellation reasons help here. Stripe can collect one when people cancel through its customer portal. Sort those by channel, and a pattern tends to show up after ten or so. There's more on this in [finding the channels whose customers churn](#churn-by-acquisition-channel).

## How to get the data

In a spreadsheet, you need three things per customer: the channel of their first visit, the date they started, and what they paid in each month after that. The last two are in Stripe. The first is the hard one, and you can only record it from now on.

We make PulseARR, which does this on its Channels page, under **Who stays**. For every channel it shows how many customers were still paying after 1, 3, 6 or 12 months, how much of their MRR was kept, and what one customer was worth over that time. It only includes customers who started long enough ago, and it marks any channel with fewer than five of them, so you aren't fooled by a lucky pair. It credits the first visit and reads Stripe only.

If you have hundreds of customers and need LTV split by country, plan and company size as well, look at a dedicated subscription analytics tool. We compare several in our [subscription analytics guide](#best-subscription-analytics-software).

## FAQs

### How many customers do I need to compare channels?

Ten or more per channel gives you something to work with, and 30 is much better. Under five, read their names and stories, and leave the percentages alone.

### What's the difference between LTV and worth over six months?

LTV is an estimate of everything a customer will ever pay. Worth over six months is what they did pay in that time. The second is smaller, and it's the safer one for ranking channels.

### Should I use revenue or profit for LTV?

Use revenue to compare channels that cost about the same to serve. Use gross profit, which is revenue minus the direct cost of serving the customer, when you're deciding how much to spend.

### Can a channel with high churn still be worth it?

Yes, if it's cheap enough. Work out what a customer is worth over six months and subtract what you paid to get them. If there's a healthy amount left, keep it.

## Your next step

Pick the month from half a year ago, list everyone who started then, and mark who's still with you. Add the channel where you know it. It's a 20-minute job for most small teams, and it often changes which channel people brag about.

You can see a finished version in the [PulseARR demo](https://app.pulsearr.com/demo): open Channels, then choose **Who stays**.
