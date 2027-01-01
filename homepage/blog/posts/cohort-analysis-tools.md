---
title: 9 Best Cohort Analysis Tools in 2027
description: Revenue cohorts show if customers keep paying, product cohorts show if they keep coming back. 9 tools for both, with prices and a free SQL query.
publish: 2027-02-12T07:02:00-05:00
---

Of the customers who joined you in September, how many still pay? If you can answer that for every month, you can see whether your business is getting better or only getting bigger.

That's a cohort: a group of people who started at the same time, followed month by month. For a subscription business, **PulseARR** gives you revenue cohorts from Stripe with nothing to set up, and **ProfitWell Metrics** does it free. To see whether people keep using your product, **Mixpanel** is the easiest start. The catch is that those are two different kinds of cohort, and picking a tool for the wrong kind is the most common mistake people make here.

PulseARR is our own, so weigh its place on the list yourself. Prices and features come from each company's website, checked on January 1, 2027.

## Revenue cohorts and product cohorts

| | Revenue cohort | Product cohort |
|---|---|---|
| Who's in it | Customers who first paid in the same month | People who signed up in the same week |
| What "still here" means | They still pay | They came back and did something |
| Where the data lives | Stripe or another billing tool | Events from your app |
| Who reads it | Founder, finance, marketing | Product team |
| How fast it moves | Months | Days and weeks |

They can disagree, and that's when they're most useful. Here's a made-up case. Your product cohorts show that half of September's customers stopped logging in by week six. Your revenue cohort shows 94% of them still paying.

Good news? Not for long. Those people forgot to cancel, and they'll remember. The product cohort saw it two months before the money did.

## Reading one without getting a headache

This table is made up too. Each row is the group that started paying in that month, and each cell is the share of their monthly revenue that's left.

| Started | Customers | Month 1 | Month 2 | Month 3 | Month 4 |
|---|---|---|---|---|---|
| July | 40 | 90% | 82% | 80% | 79% |
| August | 52 | 88% | 81% | 78% | |
| September | 45 | 93% | 90% | | |
| October | 61 | 95% | | | |

Read it in two directions.

**Across a row,** you want the drop to slow down. July lost 10 points, then 8, then 2, then 1. Whoever was going to leave has mostly left, and the rest are your real customers.

**Down a column,** you want each month to beat the one above it. Month 1 went from 88% in August to 93% and then 95%. Something you changed in late summer helped, and it's worth finding out what.

Don't make a big decision on a single cell. With 40 customers on similar plans, one person leaving moves the number by 2.5 points.

## 9 best cohort analysis tools in 2027

| Tool | Kind of cohort | Best for | Free option | Paid from |
|---|---|---|---|---|
| PulseARR | Revenue | Retention by marketing channel | 2,500 events in total | $9 a month |
| ChartMogul | Revenue | Slicing by plan, country or your own labels | Up to $10K MRR | $57 a month, billed yearly |
| ProfitWell Metrics | Revenue | Free cohorts at any size | Everything | Free |
| Stripe Billing | Revenue | Checking what you already have | Comes with Stripe Billing | 0.7% of billing volume |
| RevenueCat | Revenue | Mobile app subscriptions | Up to $2,500 a month tracked | 1% of tracked revenue |
| Mixpanel | Product | Retention that anyone can build | 1 million events a month | $0, then by usage |
| Amplitude | Product | Comparing groups by behavior | 2 million events a month | $0, then by usage |
| PostHog | Product | Developers | 1 million events a month | Pay per use |
| Google Analytics | Product, on websites | A rough look for free | Everything | Free |

## Tools for revenue cohorts

### 1. PulseARR

**Best for:** Finding out which channel's customers stay
**Pricing:** Free for 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![PulseARR's revenue page](images/pulsearr-revenue.webp)

Most revenue cohorts are split by month. We make PulseARR because we wanted to split them by source as well. If customers from Google keep 90% of their revenue after three months and customers from a deal site keep 50%, that's a marketing decision, and a plain monthly table hides it.

There's a Cohorts page too, with one row for each month. You can switch between customers and money, and look back 6, 12 or 24 months. The history comes from Stripe when you connect, so the table is filled on your first day.

Here are PulseARR's main cohort features:

- Monthly cohorts by customers or by recurring revenue (every plan)
- Retention and churned revenue by channel (every plan)
- Lifetime value by channel (every plan)
- A nightly check of the numbers against Stripe (every plan)

Some limits to know about:

- Retention by channel only works for people who arrived after you installed the script. Earlier customers show as Unknown.
- It reads Stripe alone.
- It has no product cohorts. Use tool 6, 7 or 8 for those.

Overall, it's the one to choose if your next question after "how many stayed?" is "where did they come from?"

#### PulseARR pricing

- **Free:** 2,500 events in total and one website
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000

It's free while it's in private beta. See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 2. ChartMogul

**Best for:** Cutting revenue retention every way you can think of
**Pricing:** Free up to $10K MRR, then from $57 a month, billed yearly
**Website:** [chartmogul.com](https://chartmogul.com/)

![ChartMogul's AI answering a question about MRR, as shown on its homepage](images/chartmogul.webp)

A cohort table becomes powerful when you can ask "but only for yearly plans?" ChartMogul is very good at that. You can filter by plan, country, or any label you attach to customers yourself, and the table follows.

It also connects to many billing systems besides Stripe, including both app stores.

Here are ChartMogul's main features:

- Retention by cohort, with filters and segments (Free)
- An AI assistant for questions about your numbers (Free)
- Up to 5 billing systems in one view (Pro)
- Your data sent to a warehouse (Pro)

Some limits to know about:

- The price grows with your revenue.
- Where a customer came from isn't in your billing data, so you'd have to add that label on your own.

Overall, it's the most flexible choice for money questions, and it costs nothing while you're small.

#### ChartMogul pricing

- **Free:** up to $10K in monthly recurring revenue
- **Starter:** $57 a month
- **Pro:** $99 a month
- **Enterprise:** from $19,900 a year

The Starter and Pro figures are billed yearly, for a company with $450K in yearly revenue. See [ChartMogul's pricing](https://chartmogul.com/pricing/).

### 3. ProfitWell Metrics

**Best for:** Revenue cohorts without a bill
**Pricing:** Free
**Website:** [paddle.com/profitwell-metrics](https://www.paddle.com/profitwell-metrics)

![ProfitWell Metrics, as shown on Paddle's website](images/profitwell.webp)

Cohorts, churn and recurring revenue, free at any size. That's the offer, and there's no trick to it. Paddle owns ProfitWell and would be happy if you bought its payment product one day.

You can compare yourself with other subscription companies as well. That helps when you're staring at "82% in month two" with no idea if it's good.

Here are ProfitWell Metrics' main features, all free:

- Cohorts and customer segments
- Recurring revenue, churn and revenue per customer
- Benchmarks from similar companies
- Connections to Stripe, Chargebee, Paddle and others

Some limits to know about:

- There's no paid version to move to if you outgrow it.
- It starts at the first payment, so trials and marketing are outside its view.

Overall, connect it even if you choose something else. A second opinion on churn is worth having, and this one is free.

#### ProfitWell Metrics pricing

It's free, with no limit on revenue.

### 4. Stripe Billing

**Best for:** People who haven't looked at their Stripe reports yet
**Pricing:** 0.7% of billing volume, with the reports included
**Website:** [stripe.com/billing](https://stripe.com/billing)

![The Stripe Billing page](images/stripe-billing.webp)

Before you buy anything, open Stripe. If it runs your subscriptions, there's a report called [retention by cohort](https://docs.stripe.com/billing/subscriptions/analytics) waiting for you, along with churn and trial conversion.

It's plain, and it's built on the source itself. If another tool gives you a very different number, this is where you check.

Here are Stripe Billing's main analytics features, all included:

- Retention by cohort
- Trial conversion, churn and lifetime value
- Settings for how discounts and unpaid invoices count
- Downloads for your own spreadsheet

Some limits to know about:

- It only knows billing. Nothing about sources or product use appears.
- Filtering by product is still a preview feature.

Overall, it may be all you need for your first year.

#### Stripe Billing pricing

You pay 0.7% of what you bill through it, which covers the whole subscription system. See [Stripe Billing's pricing](https://stripe.com/billing/pricing).

### 5. RevenueCat

**Best for:** Subscriptions sold inside a mobile app
**Pricing:** Free up to $2,500 a month, then 1%
**Website:** [revenuecat.com](https://www.revenuecat.com/)

![RevenueCat's Charts page](images/revenuecat.webp)

App store subscriptions behave in their own way. People start a trial by tapping once, and many cancel within the hour. RevenueCat knows these habits and has a cohort explorer with predictions of when a group will have paid back what it cost to win them.

Here are RevenueCat's main features, all included:

- A cohort explorer with predicted payback
- More than 40 charts on trials, churn and renewals
- Comparisons with similar apps
- Paywalls you can test

Some limits to know about:

- A developer needs to put its code in your app.
- The 1% is taken on the amount before Apple's or Google's share.

Overall, if your customers pay through an app store, choose this and skip the rest of this half.

#### RevenueCat pricing

- **Pro:** free up to $2,500 a month in tracked revenue, then 1%
- **Enterprise:** custom

At $8,000 a month, that's about $80. See [RevenueCat's pricing](https://www.revenuecat.com/pricing/).

## Tools for product cohorts

### 6. Mixpanel

**Best for:** A retention table in five minutes
**Pricing:** Free for 1 million events a month
**Website:** [mixpanel.com](https://mixpanel.com/)

![Mixpanel's product analytics page](images/mixpanel.webp)

Choose how people start, choose what counts as coming back, and Mixpanel draws the table. Then break it down by anything you've recorded, such as plan or first campaign.

The word "cohort" has a second meaning here, by the way. Mixpanel uses it for any saved group of people, such as "invited a friend last week." Don't let that confuse you in the help pages.

Here are Mixpanel's main cohort features:

- Retention reports by day, week or month (Free)
- Breakdowns by source, plan or country (Free)
- Recordings of people in a group (Free)
- Saved groups you can reuse (Growth)

Some limits to know about:

- It follows use, and payments only if you send them in.
- Your table is only as good as the action you choose for "came back." Opening the app is a weak one.

Overall, it's the best first tool for product retention.

#### Mixpanel pricing

- **Free:** 1 million events a month
- **Growth:** $0 to 2 million events, then $94 a month for 3 million

See [Mixpanel's pricing](https://mixpanel.com/pricing/), or read our [Mixpanel review](#mixpanel-review) first.

### 7. Amplitude

**Best for:** Finding the habit that makes people stay
**Pricing:** Free for 2 million events a month
**Website:** [amplitude.com](https://amplitude.com/)

![Amplitude, as shown on its homepage](images/amplitude.webp)

Amplitude shines at the next question: what did the people who stayed have in common? You can build a group from behavior, such as "made three reports in week one," and put its retention curve on the same chart as everyone else's.

Here are Amplitude's main cohort features:

- Retention charts with custom start and return actions (Free)
- 20 saved behavioral groups (Plus)
- Conversion drivers, which look for actions linked to success (Growth)

Some limits to know about:

- On Free, you can look at retention and can't save a behavioral group.
- People who make three reports may stay because they already wanted to. The chart shows a link, and you'd need a test to show a cause.

Overall, it's for teams ready to spend an afternoon a week on this.

#### Amplitude pricing

- **Free:** 2 million events a month
- **Plus:** $0 to 2 million events, then $94 a month for 3 million
- **Growth and Enterprise:** custom

See [Amplitude's pricing](https://amplitude.com/pricing).

### 8. PostHog

**Best for:** Developers who'd like to write the query themselves
**Pricing:** Free for 1 million events a month
**Website:** [posthog.com](https://posthog.com/)

![PostHog's product analytics page](images/posthog-product-analytics.webp)

PostHog draws retention tables like the others, and then lets you go off the menu. If your idea of "active" is two exports and a shared link within ten days, you can write that in SQL. You can also bring in Stripe data and put use and money in one query, which is rare.

Here are PostHog's main cohort features, free within its monthly limits:

- Retention, lifecycle and stickiness charts
- Saved groups of people, without a paid plan
- SQL on your events and connected sources
- Recordings of anyone in a group

Some limits to know about:

- Combining use and revenue is possible, and you're the one who builds it.
- Above a million events a month, those from known users cost more than in tools 6 and 7.

Overall, it's the widest option here for someone technical.

#### PostHog pricing

It's free for 1 million events a month, with pay-per-use prices above that on [PostHog's pricing page](https://posthog.com/pricing).

### 9. Google Analytics

**Best for:** A first look at whether visitors return
**Pricing:** Free
**Website:** [analytics.google.com](https://marketingplatform.google.com/about/analytics/)

![Google Analytics, as shown on its homepage](images/google-analytics.webp)

If Google Analytics is already on your site, open Explore and choose the cohort template. You'll get a table of people who first visited in a given week and how many came back.

Treat it as a sketch. These cohorts [look at devices and leave out user IDs](https://support.google.com/analytics/answer/9670133?hl=en), so a person with a phone and a laptop is two visitors, and retention looks lower than it is.

Here are Google Analytics' main cohort features, all free:

- A cohort template by day, week or month
- A choice of starting and returning actions
- Breakdowns by country or channel

Some limits to know about:

- You can look back 2 months by default and 14 at most on the free version, so change the setting early.
- It's made for websites more than for products with accounts.

Overall, it's fine for a blog or a shop, and too rough for a SaaS product.

#### Google Analytics pricing

It's free for nearly everyone.

## Build one yourself with SQL

If your subscriptions are in your own database, you might not need a tool at all. This query for PostgreSQL gives you customers left in each month after they joined. It expects a table called `subscriptions` with one row for each customer.

```sql
-- customer_id, started_at, ended_at (null while active)
with cohorts as (
  select customer_id,
         date_trunc('month', started_at) as cohort,
         started_at, ended_at
  from subscriptions
),
months as (
  select generate_series(0, 11) as n
)
select to_char(cohort, 'YYYY-MM') as cohort,
       n as month,
       count(*) as customers,
       count(*) filter (
         where ended_at is null
            or ended_at >= started_at + n * interval '1 month'
       ) as still_paying
from cohorts cross join months
where cohort + (n + 1) * interval '1 month' <= date_trunc('month', now())
group by 1, 2
order by 1, 2;
```

Divide `still_paying` by `customers` and you have your table. The `where` line skips months that aren't over yet, so a new group doesn't look worse than it is. If customers can leave and return, you'll need one row per period and a bit more work, and that's usually when a tool starts to earn its price.

## Which one should you pick?

- **You sell subscriptions on Stripe and care about marketing:** PulseARR. Our guide to [churn by acquisition channel](#churn-by-acquisition-channel) shows what to do with the result.
- **You want the numbers for free:** ProfitWell Metrics, or Stripe's own report.
- **You sell through several billing systems:** ChartMogul.
- **You want to know if people use the thing:** Mixpanel, or PostHog if you code.
- **You have under 30 customers:** a spreadsheet with their names. At that size you can remember why each one left, and no chart will tell you that.

If you can run two, choose one from each half. They'll warn you about different things. There's more on the money side in our list of [subscription analytics software](#best-subscription-analytics-software).

## FAQs

### What is a cohort analysis tool?

It's software that groups people by when they started and shows how many are still active or paying after each week or month. Some work from billing data and others from events in your product.

### How many customers do I need for cohort analysis?

About 30 in each group is a sensible minimum, and more is better. Below that, join months together into quarters so that one person leaving doesn't swing the result.

### What's the difference between a cohort and a segment?

A cohort shares a starting time, such as everyone who joined in May. A segment shares something else, such as a country or plan. Some tools, Mixpanel and Amplitude among them, use "cohort" for both.

### Can I do cohort analysis in Excel?

Yes, if you can export customers with start and end dates. It's a good way to learn how it works. Doing it by hand every month gets old, so most people move to a tool within the year.

### What is a good retention rate for a cohort?

It depends a great deal on price and who you sell to. The shape tells you more than the number: a curve that flattens after a few months is healthy, and one that keeps falling at the same speed isn't.

Your first step is free. Open Stripe's retention by cohort report and look at month three for your last four groups. If you wonder where the good groups came from, [that's the page to open in our demo](https://app.pulsearr.com/demo).
