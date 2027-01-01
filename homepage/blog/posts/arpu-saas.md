---
title: What Is ARPU, and How Do You Raise It?
description: ARPU is what an average customer pays you per month. Learn the formula, why it can fall in a good month, and four ways to raise it, with the math.
publish: 2027-03-01T07:36:00-05:00
---

Last month you added ten customers, your MRR went up by $190, and your ARPU went down. Did something go wrong?

No. ARPU is average revenue per user: your monthly recurring revenue divided by your paying customers. Those ten people all chose your cheapest plan, so they pulled the average down while making you richer. That's the first thing to understand about ARPU. It describes the mix of your customers, and it doesn't grade your month.

Here's how to calculate it, read it, and push it up when that's the right thing to do.

## The formula

**ARPU = MRR ÷ paying customers**

Take both numbers on the same day, and leave free users and trials out. Here's a made-up company with three plans, which we'll use all the way through:

| Plan | Price a month | Customers | MRR | Share of customers | Share of MRR |
|---|---|---|---|---|---|
| Starter | $19 | 60 | $1,140 | 67% | 37% |
| Growth | $49 | 25 | $1,225 | 28% | 39% |
| Scale | $149 | 5 | $745 | 6% | 24% |
| **Total** | | **90** | **$3,110** | | |

$3,110 ÷ 90 = **$34.56**

Not one customer pays $34.56. Most pay $19, and five pay $149. An average describes the group and nobody in it, so the table above will usually teach you more than the single figure.

You may see ARPA, average revenue per account, used for the same thing. If ten people share one subscription, that's one account. Both PulseARR, our own tool, and [Stripe's reports](https://docs.stripe.com/billing/subscriptions/analytics) divide by paying customers and call it ARPU.

## Why ARPU moves

Back to the question at the top. Add ten Starter customers:

- MRR: $3,110 + $190 = $3,300
- Customers: 100
- ARPU: $3,300 ÷ 100 = **$33.00**

ARPU fell by $1.56 and the business grew by 6%. It works in reverse too. If ten Starter customers leave, ARPU rises to $36.50, and that's no reason to celebrate.

So before you react, check what moved:

| ARPU | MRR | What's probably going on |
|---|---|---|
| Up | Up | Upgrades, or larger customers arriving |
| Down | Up | Lots of smaller customers joining |
| Up | Down | Small customers leaving |
| Down | Down | Larger customers leaving or downgrading |

Only the last row is clearly bad news.

## Four ways to raise it

### 1. Help people move up a plan

If 10 of the 60 Starter customers moved to Growth, you'd gain $30 from each, or $300 a month. ARPU would go from $34.56 to $37.89 without one new customer.

Look for the customers who are bumping into a limit, such as seats, projects or exports, and tell them what the next plan would change for them. It helps if the limits follow how people grow. A cap on team members feels fair to a team that's hiring. A cap on a basic feature feels like a trap.

### 2. Charge new customers more

Raising prices for new people only is the gentlest way to try it, because nobody's existing deal changes. ARPU will climb slowly as the mix turns over.

Before you change a price, work out how many sales you can afford to lose. Growth brings in $49 × 25 = $1,225. At $59, you need 1,225 ÷ 59 = 20.8 customers to match it. With 21 you'd be slightly ahead, at $1,239. So for every 25 people who would have bought at $49, you can lose 4 and still come out fine. Lose 5, and you're $45 behind.

That's your decision rule: if you think the higher price would put off fewer than one in six buyers, it's worth a test.

### 3. Add something worth paying extra for

Extra seats, a second workspace, priority support. An add-on lets your keenest customers spend more without making the entry plan dearer for everyone else. One popular add-on is easier to run than five nobody can tell apart.

### 4. Bring in customers who need the bigger plan

Your channels don't send the same people. In our demo data, 11 customers from ChatGPT brought $1,289 in new MRR, about $117 each, while 14 from Google brought $1,036, or $74 each. If your own numbers look like that, more effort on the first channel raises ARPU on its own.

To check yours, divide new MRR by new customers for each source. We go further into that in [which marketing channels bring paying customers](#marketing-channel-performance).

## When not to chase it

A higher ARPU isn't always the goal. Be careful when:

- **Your cheap plan feeds the expensive one.** If a third of Growth customers started on Starter, closing Starter would starve Growth next year.
- **Support takes more time per large customer.** A $149 customer who writes to you daily may be less profitable than eight who never do.
- **You only have a few large customers.** In our example, five Scale customers hold 24% of MRR. Two of them leaving would take $298 a month with them, and ARPU would fall to $31.95.

Yearly plans also lower ARPU a little, because most come with a discount. A $49 plan sold at 20% off for the year counts as $39.20 a month. People on yearly plans commit for longer, so it can be a good trade even with the lower average. The details are in our [reference on annual plans and coupons](#annual-plans-mrr).

## Read it by group

One ARPU for the whole company hides more than it shows. Split it in three ways, and it starts to be useful:

- **By plan,** to see how customers are spread, as in our first table.
- **By month joined,** to see whether recent customers choose bigger plans than early ones.
- **By channel,** to see who attracts the customers that need more.

If ARPU for this quarter's new customers is above your overall ARPU, the total will drift upward over time even if you do nothing else.

## FAQs

### What is the difference between ARPU and ARPPU?

ARPPU counts paying users only, and some companies divide ARPU by everyone, including free users. This matters mostly in games and apps with lots of free accounts. In SaaS, ARPU nearly always means paying customers.

### How do you calculate yearly ARPU?

Multiply the monthly figure by 12. Our example company's $34.56 is about $415 a year. Dividing last year's revenue by today's customers doesn't work well, because many of today's customers weren't here all year.

### What is a good ARPU for SaaS?

One that leaves room for what it costs you to win and support a customer. If you spend $300 to win someone, a $20 ARPU means waiting well over a year to get it back, and $100 means a few months.

### Does ARPU affect LTV?

Directly. Lifetime value is usually ARPU divided by churn, so raising ARPU by 10% raises LTV by 10%, as long as people don't start leaving faster. [Here's how to calculate LTV](#saas-ltv-calculation).

## One thing to try this week

Make the plan table from the start of this article with your own numbers. It takes five minutes, and the last two columns tend to surprise people. If one plan has most of your customers and very little of your revenue, you've found the place to start.
