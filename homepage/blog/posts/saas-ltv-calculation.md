---
title: How to Calculate LTV for SaaS
description: Learn the simple LTV formula for SaaS, why it swings wildly when you're small, and three ways to get a customer lifetime value you can safely plan with.
publish: 2027-02-12T19:09:00-05:00
---

Divide what an average customer pays you per month by the share of customers you lose per month. That's LTV, or customer lifetime value: a guess at what one customer will pay you before they leave.

**LTV = ARPU ÷ monthly customer churn rate**

ARPU is average revenue per user, which is your MRR divided by your paying customers. So if the average customer pays $60 a month and 4% leave each month, LTV is $60 ÷ 0.04 = $1,500.

It took ten seconds, and the answer looks solid. For a young company it usually isn't, and this guide is mostly about why, and what to do in the meantime.

## Why the formula works

If 4% of customers leave each month, the average customer stays about 1 ÷ 0.04 = 25 months. At $60 a month, 25 months is $1,500.

So every LTV figure has a hidden claim inside it: "customers stay for this long". It's a good habit to say that part out loud. If your company is seven months old and your LTV says people stay for 25, you're predicting something nobody has seen yet.

## How one customer can halve your LTV

Here's a made-up company with 25 customers paying $60 each. Look at what happens to LTV depending on who cancels this month:

| Customers who left | Monthly churn | Expected stay | LTV |
|---|---|---|---|
| 0 | 0% | Can't be calculated | No answer |
| 1 | 4% | 25 months | $1,500 |
| 2 | 8% | 12.5 months | $750 |

One extra person leaving took $750 off the value of every customer. Nothing about the product changed. If nobody leaves, you'd be dividing by zero, and your LTV would be endless.

That's why some dashboards show a blank. In PulseARR, the tool we make, LTV has no value when nobody churned in the last 30 days, because a made-up number would be worse than none.

It also explains why LTV is at its most exciting right after launch. You have few customers, and they've had little time to leave.

## Three ways to get a steadier number

### 1. Average churn over three months

Treat the quarter as one pool, so a single cancellation carries less weight. Suppose the same company had these three months:

| Month | Customers at the start | Left |
|---|---|---|
| April | 25 | 1 |
| May | 28 | 2 |
| June | 31 | 0 |
| **Total** | **84** | **3** |

That's 3 ÷ 84 = 3.57% a month, so LTV is $60 ÷ 0.0357, or about $1,680. Taken one month at a time, you'd have seen $1,500, then $840, then nothing at all.

### 2. Cap the lifetime

Decide on the longest stay you're willing to believe, and stop there. Many careful teams use three years, and a company under two years old might use 24 months.

With a 24-month cap, $60 a month can't be worth more than $1,440, whatever the churn rate says. You'll be wrong on the low side now and then. That's the cheaper mistake, because LTV is mainly used to decide how much to spend.

### 3. Use what customers have really paid

Skip the prediction. Take everyone who joined at least six months ago and work out what they've paid on average in their first six months, including the ones who left.

Say 20 people joined six months ago and together they've paid $5,400. That's $270 each, and no assumption was needed. You can then say, "a customer is worth at least $270 in six months, and we don't know the rest yet". It's less impressive and far more useful.

A [cohort table](#stripe-cohort-analysis) gives you this for every group of sign-ups at once.

## Should you include costs?

The basic formula uses revenue. Serving a customer costs something, so a stricter version multiplies by gross margin, which is the share of revenue left after hosting, support and payment fees.

With an 80% margin, the $1,500 in our first example becomes $1,500 × 0.8 = **$1,200**.

Use the margin version whenever you compare LTV with what you spend to win customers. Otherwise you'd be paying for adverts with money that already went to your hosting company. For comparing one channel or plan with another, the plain version is fine, since the margin is usually about the same on both sides.

Tools don't all do this the same way. [Stripe divides ARPU by subscriber churn](https://docs.stripe.com/billing/subscriptions/analytics) with no margin, and so do we, though our churn rates differ slightly: Stripe adds new subscribers to the number it divides by. If your LTV doesn't match between two tools, start there.

## LTV and the famous 3 to 1 rule

You'll hear that LTV should be at least three times what it costs to win a customer. It's a handy rule of thumb for a company with a few years of data.

Early on, we'd be careful with it. Take the 25-customer company again, spending $300 to win each one. In a month when one person leaves, the ratio is 5 to 1 and you should spend more. In a month when two leave, it's 2.5 to 1 and you should stop. You can't run a budget like that.

Until your churn settles, ask how many months it takes to earn back what you spent. That answer relies on weeks of data in place of years. Here's [how CAC payback works](#cac-payback-period).

## Where LTV really earns its place

Even a rough LTV is useful for comparing groups, because the same errors apply to each side.

- **By plan:** if yearly customers last twice as long, a yearly discount might pay for itself.
- **By channel:** customers from one source may be worth several times those from another. We show this in [comparing LTV by marketing channel](#ltv-by-channel).
- **By month joined:** if the customers from this spring are worth more than last spring's, your onboarding is improving.

Within each group, keep the size in mind. An LTV from four customers is an anecdote.

## A quick way to decide which version to use

| Your situation | Use |
|---|---|
| Under 50 customers, or under a year old | What customers have really paid so far |
| 50 to 300 customers | Three-month average churn, capped at 24 to 36 months |
| More than 300 customers and steady churn | The standard formula, checked each quarter |
| Deciding an advertising budget | Any of these, multiplied by gross margin |

These cut-offs are our suggestion. Move them if your churn is unusually calm or wild.

## FAQs

### What is a good LTV for SaaS?

There's no single number, since a $10 app and a $1,000 platform can both be healthy. The useful test is whether LTV, after margin, comfortably covers what you spend to win a customer.

### Should I use customer churn or revenue churn for LTV?

Customer churn matches the idea of "how long does one customer stay", so it's the usual choice. Revenue churn can go negative when upgrades are strong, and then the formula breaks.

### How do I calculate LTV with no churn yet?

You can't with the formula. Use what customers have paid so far, and say how many months it covers. Being without churn is a nice problem, and it rarely lasts.

### Is LTV the same as CLV?

Yes. LTV, CLV and CLTV are different abbreviations for customer lifetime value.

## The sentence to take away

Whenever you share an LTV, finish it with "if customers stay for X months". If X makes you raise an eyebrow, use the capped version.

You can work out both halves from numbers you already have, starting with your [churn rate](#saas-churn-rate). If you'd like them calculated from Stripe for you, along with what customers from each channel are worth, take a look at [PulseARR's plans](https://pulsearr.com/pricing/), which start with a free one.
