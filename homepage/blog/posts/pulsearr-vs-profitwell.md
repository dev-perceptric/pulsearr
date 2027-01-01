---
title: PulseARR vs ProfitWell Metrics (2027)
description: ProfitWell Metrics is free at any size, so what would you pay PulseARR for? A plain comparison of metrics, traffic data, limits and cost.
publish: 2027-02-21T11:14:00-05:00
---

ProfitWell Metrics is free. It's free for two people or two hundred, at $1,000 in monthly revenue or $1 million. We make PulseARR, and after a small free plan, ours isn't. So let's start with the question you're probably asking: why would you pay us?

**If you only want to watch MRR and churn, you shouldn't. Use ProfitWell. PulseARR is worth paying for when you also want to know which marketing brought those customers, and whether they stayed.** That's the difference, and the rest of this page will help you decide if it matters to you.

Prices and features were checked on January 1, 2027.

## PulseARR vs ProfitWell at a glance

| | PulseARR | ProfitWell Metrics |
|---|---|---|
| Price | Free for your first 2,500 events, then from $9 a month | Free, with no limit on size |
| MRR, churn, LTV, ARPU | Yes | Yes |
| Cohorts | Yes | Yes |
| Benchmarks | No | Yes, against 30,000 companies |
| Website visitors and sources | Yes | No |
| New MRR and churn by channel | Yes | No |
| Billing tools | Stripe | Stripe, Chargebee, Recurly, Braintree, Paddle and others |
| How often it updates | New customers appear in a live feed | Every 3 to 6 hours on the free plan |
| Failed payment help | No | Sold separately, as Retain |
| Team members | Unlimited | Unlimited |
| Made by | Us | Paddle, a payments company |

MRR is monthly recurring revenue. LTV is lifetime value, or what a typical customer pays you before they leave. ARPU is the average revenue from each customer.

## What ProfitWell gives you for free

![ProfitWell Metrics on Paddle's website](images/profitwell.webp)

It's a proper product, and we wouldn't want you to think otherwise. You connect your billing tool, wait a couple of hours, and get [MRR, churn, upgrades, downgrades, lifetime value and cohorts](https://www.paddle.com/profitwell-metrics). You can split customers into segments and compare yourself with similar companies.

It works with more billing tools than we do, too. If you're on Chargebee, Recurly or Paddle, this comparison is over, because PulseARR only reads Stripe.

## What PulseARR adds

![PulseARR's Overview, with visitors and MRR together](images/pulsearr-overview.webp)

PulseARR has a second half: your website. It counts visitors, and remembers where each one came from. When one becomes a customer in Stripe, the two records are joined.

Here's what that looks like with the sample data in our demo:

| First source | Visitors | New customers | New MRR |
|---|---|---|---|
| ChatGPT | 607 | 11 | $1,289 |
| Google | 3,925 | 14 | $1,036 |
| Direct | 2,075 | 9 | $591 |
| Product Hunt | 1,529 | 8 | $442 |

ProfitWell would show you all of this MRR, added together and correct. What it can't show is that, in this sample, ChatGPT sent about a sixth of the visitors Google did and more MRR.

Would that change anything for you? If you'd write differently, spend differently or cancel something because of it, then it's worth money. If not, it's trivia.

## Do you need both halves in one tool?

You could run ProfitWell for revenue and a free website tool such as Google Analytics for visits. Lots of companies do.

The trouble is the gap in the middle. Google Analytics knows that 3,925 people came from Google. ProfitWell knows you gained 50 customers. Neither knows that customer number 23 was one of those 3,925 people. You can close the gap yourself by saving the source at signup and adding it to your customer records. [Tracking signup source](#track-signup-source) explains how, and it's a good weekend project if you have a developer.

PulseARR does that matching for you. Roughly speaking, you're paying $9 or $19 a month to skip that project and its upkeep.

## The cost, including your time

Here's a made-up example. Priya runs an app with 30,000 website events a month and $12,000 in MRR.

- **ProfitWell alone:** $0 a month. She doesn't see channels.
- **ProfitWell plus a spreadsheet:** $0, and about two hours a month to match signups with sources. If her time is worth $50 an hour, that's $100.
- **PulseARR:** $19 a month, since 30,000 events is above our 10,000 plan. About ten minutes to read.

If Priya wouldn't have made the spreadsheet anyway, the fair comparison is $19 against $0. Only she can say if it's worth it.

Our plans go up with traffic: $9 for 10,000 events a month, $19 for 100,000 and $29 for 200,000. An event is a page view, a goal or a sign-in. You'll find the rest on [our pricing page](https://pulsearr.com/pricing/). During the private beta, PulseARR is free as well.

## Small differences in the numbers

You may see slightly different totals if you run both. The usual reasons:

- **Coupons** lower MRR in both tools. In PulseARR they stop lowering it when the coupon runs out.
- **Late payments.** We stop counting a subscription once its invoice is more than 30 days late.
- **Timing.** ProfitWell's free plan can be a few hours behind, so compare yesterday and leave today out of it.

A gap of 1% or 2% is nothing to worry about. If it's 10%, look for one large customer on an unusual deal.

## Where ProfitWell wins

- It's free, and it stays free as you grow.
- It supports more billing tools.
- It has benchmarks, so you can see whether 4% churn is normal for a company like yours.
- If failed payments hurt, you can add [Retain](https://www.paddle.com/retain) from the same company.

## Where PulseARR wins

- You see revenue by source, campaign and first page.
- You see which channels lose customers, and it may not be the one you'd guess.
- It can replace your website analytics, so there's one less login.
- Claude and other AI apps can read it through [our MCP server](https://pulsearr.com/mcp/), and ask about traffic and revenue together.

## Using them together

There's no clash. Both read your billing without changing it. You could keep ProfitWell for benchmarks and use PulseARR for marketing. We'd suggest picking one as the "official" MRR, so that nobody has to explain why two screens differ by $14.

Paddle customers should know that ProfitWell is the easier choice for them, full stop. And if you're comparing ProfitWell with a paid metrics tool, [ChartMogul vs ProfitWell](#chartmogul-vs-profitwell) is the page to read.

## FAQs

### Is ProfitWell Metrics really free?

Yes. Paddle owns it and earns money from payments and from Retain. Metrics itself has no charge and no revenue limit.

### Can ProfitWell show where customers came from?

It doesn't track website visits or marketing channels. It starts with the customer's billing record.

### Is PulseARR free?

There's a free plan for your first 2,500 events in total, with no time limit and no card. After that, plans start at $9 a month.

### Should a new startup use ProfitWell or PulseARR?

If you have under ten customers, ProfitWell or even a spreadsheet is enough for revenue. PulseARR starts to help when you're trying three or four ways of getting customers and can't tell which one works.

### Does PulseARR have benchmarks?

No. You can compare your channels with each other, and not with other companies.

## One small test before you pay anyone

Ask yourself where your last five customers came from. If you can answer all five, ProfitWell will serve you well, and we're happy for you. If you got stuck on the second one, have a look at [our live demo](https://app.pulsearr.com/demo) and see whether the Channels page would have told you.
