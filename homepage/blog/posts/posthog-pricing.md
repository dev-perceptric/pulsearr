---
title: PostHog Pricing: What You'll Really Pay (2027)
description: PostHog's free limits and real prices, product by product, with the full monthly math for one small SaaS and the settings that keep the bill at zero.
publish: 2027-01-28T17:22:00-05:00
---

Most small SaaS companies will pay PostHog nothing. The free allowance covers 1 million events, 5,000 recordings and a lot more each month, and PostHog's own pricing page says 97% of companies using it never pay.

The bill gets harder to guess once you pass those limits, because PostHog doesn't sell one plan. It sells more than a dozen products, and each has its own meter. So let's run the numbers for one made-up company, see which meter moves first, and then look at what happens as it grows.

One thing before the math: we make PulseARR, a smaller analytics tool that covers part of what PostHog does. It comes up once near the end. Prices and features here come from [PostHog's pricing page](https://posthog.com/pricing) and documentation, checked on January 1, 2027.

## The two plans

You choose between two plans, and neither charges per teammate.

| | Free | Pay-as-you-go |
|---|---|---|
| Base price | $0, no card | $0, card needed |
| Monthly free allowance | Included | The same allowance, every month |
| At the limit | Tracking stops until next month | You pay for the extra |
| Projects | 1 | 6 |
| Data kept for | 1 year | 2 years |
| Recordings kept for | 1 month | 90 days |
| Support | Community | Email |

Adding a card doesn't remove the free allowance. If you stay under every limit on pay-as-you-go, the bill is still $0, and you get a second year of data. That makes it worth doing once you rely on the tool, as long as you set spending limits the same day.

## What each product costs

These are the meters a small SaaS is likely to meet. The last column is the first paid price, and it drops as you use more.

| Product | Free every month | Then, to start with |
|---|---|---|
| Events (anonymous) | 1 million | $0.00005 each |
| Events (identified) | Share the same million | $0.000248 each |
| Web recordings | 5,000 | $0.005 each |
| Feature flag requests | 1 million | $0.0001 each |
| Errors | 100,000 | $0.00037 each |
| Survey responses | 1,500 | $0.10 each |
| Rows from connected sources, such as Stripe | 1 million | $0.000015 each |
| AI assistant credits | 500 | $0.01 each |

A/B tests use the feature flag meter. Web analytics, the simpler dashboard for website traffic, is counted with your events and has no charge of its own.

## The word that changes the price: identified

PostHog splits events into two kinds. An anonymous event comes from a visitor you don't know. An identified one belongs to a person, because your code told PostHog who signed in.

Identified events cost about five times more at first: $0.000248 against $0.00005. They're more useful too, since you need them to follow one customer over several weeks. By default, the website script only creates a person once you identify someone, while the server libraries [treat events as identified](https://posthog.com/docs/data/anonymous-vs-identified-events) unless you say otherwise.

Here's how that plays out at different sizes, using the published tiers:

| Events a month | All anonymous | All identified |
|---|---|---|
| 1 million | $0 | $0 |
| 2 million | $50 | $248 |
| 3 million | $84 | $352 |
| 5 million | $153 | $560 |
| 10 million | $324 | $1,080 |

Your own bill will land between the columns. The more of your traffic that comes from people who are signed in, the closer you'll be to the right one.

## A worked example: one small SaaS

Meet Tidyplot, a company we've made up. It sells a gardening planner, has two founders, and each month sees 20,000 website visitors and 1,500 active users in the app.

**Events.** Each visitor creates about 5 events, which is 100,000. Each active user creates about 50, which is another 75,000. We picked 50 because PostHog's own [usage examples](https://posthog.com/docs/billing/estimating-usage-costs) for a document tool and a finance tool come out at 54 and 44 per user. The total is 175,000, or 17.5% of the free million.

**Flags.** Say visitors and users open 105,000 pages between them. PostHog's guide suggests counting 2 flag requests for each page view. That makes 210,000, still well inside the million.

**Recordings.** This is where it gets interesting. Tidyplot switches on recordings and leaves everything at 100%. The website brings 20,000 sessions and the app brings 12,000, so that's 32,000 recordings.

- The first 5,000 are free
- The next 10,000 at $0.005 cost $50
- The last 17,000 at $0.0035 cost $59.50

The bill is **$109.50 a month**, all of it from watching sessions. Two founders won't watch 32,000 recordings. Nobody would.

Now they change one thing. They record only the app, and only 40% of sessions. That's 4,800 recordings, and the bill goes back to **$0**.

So if you remember one tip from this page, make it this one: before you enable recordings everywhere, decide which pages you'll really watch. For most young products, that's the sign-up and the first ten minutes in the app.

## What about ten times bigger?

Suppose Tidyplot grows to 200,000 visitors and 15,000 active users. At the same habits, it creates 1 million anonymous events and 750,000 identified ones.

That's 1.75 million events in total. The 750,000 above the free million cost $37.50 at the base rate. Identified events carry an extra charge with its own free million, and 750,000 stays under it. So events cost about **$38 a month**.

Flag requests would reach 2.1 million. The second million costs $100 and the next 100,000 cost $4.50, so flags add **$104.50**. They'd now cost more than twice what events do! Checking flags on your server, which PostHog calls local evaluation, or only loading them where you run a test can bring that down.

With recordings held under 5,000, the whole bill is about $142. For a company with 15,000 active users, that's hard to argue with.

## Costs people don't see coming

**Lost data at the limit.** On the free plan, events past the million are dropped for good. The same happens on a paid account when you reach a limit you set yourself. Limits protect your money, so leave some room above your normal month.

**Add-on packages.** Forcing everyone to log in through your company's sign-in system needs the Boost package at $250 a month. SAML, the version many large customers ask about, comes with Scale at $750 a month.

**Company-level reports.** If you sell to businesses and want charts by account, group analytics is another charge per event, starting at $0.000071 after the first million.

**Autocapture.** It records clicks without extra code, and every click is an event. It's a lovely way to begin. Once you know which actions matter, you can turn it off on busy pages.

## Five settings for your first day

1. Set a spending limit on every product, even the ones you aren't using. $10 each is fine to start.
2. Record only the pages you'll watch, and lower the sample rate.
3. Turn off products you don't need, so nobody switches on a new meter by accident.
4. Identify people when they sign in, and leave website visitors anonymous.
5. Put a reminder in your calendar for the second week. Two weeks of use, doubled, is a good forecast for the month.

## Can you get a discount?

Startups under two years old that have raised less than $5 million can apply for $50,000 in credit, good for 12 months. That's far more than a small company would use, so check what your usage would cost after the year ends before you switch everything on.

## Is it worth the money?

For a product team with a developer, yes. You'd pay several companies for recordings, flags, errors and product charts otherwise. Our [PostHog review](#posthog-review) covers what it's like to choose it, and [PostHog vs Mixpanel](#posthog-vs-mixpanel) compares the bill with its closest rival.

If your only question is which marketing channel brings in paying customers, you'd be setting up a lot of tool for one answer. That's the job PulseARR does. It reads Stripe and puts new monthly revenue next to each source, from $9 a month for 10,000 events. It has no recordings, flags or funnels, so it can't stand in for PostHog inside your app.

## FAQs

### Is PostHog really free?

Yes. You get 1 million events, 5,000 web recordings, 1 million flag requests and allowances for its other products every month, without a card. Data is kept for a year and you can have one project.

### How much does PostHog cost for 2 million events?

Between $50 and $248 a month, before other products. It's $50 if every event is anonymous and $248 if every one belongs to an identified person.

### Does PostHog charge per user?

It doesn't charge for teammates on either plan. Your own customers affect the bill only through the events, recordings and flag requests they create.

### Can I stop PostHog from charging me too much?

Yes. Pay-as-you-go lets you set a limit for each product, and you'll get an email at 80% and 100%. Anything over the limit isn't kept, so pick a number comfortably above a normal month.

### Is hosting PostHog yourself cheaper?

The software is free under the MIT license, but [PostHog suggests 16 GB of memory](https://posthog.com/docs/self-host) and doesn't give official support for it. With a free million events in the cloud, a small team usually saves money and weekends by not running the server.

Your next step takes five minutes. Look up last month's visitors and active users, multiply them by 5 and 50, and compare the sum with 1 million. If you're under, start free. And if revenue by channel is the number you were after, have a look at [what PulseARR costs](https://pulsearr.com/pricing/) as well.
