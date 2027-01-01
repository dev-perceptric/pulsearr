---
title: Is Google Analytics Free? GA4 and GA360 Costs (2027)
description: Google Analytics is free for most sites. See the limits of the free version, what Analytics 360 is said to cost, and the hidden costs worth planning for.
publish: 2027-02-05T20:13:00-05:00
---

Yes, Google Analytics is free. Not a trial, and not free up to a small number of visits. The standard version of Google Analytics 4 (GA4) costs nothing for the traffic levels almost every small business will ever see, and you don't need to enter a card.

There are still three places where money comes into it: the enterprise version, storing your raw data in BigQuery, and the hours somebody spends on setup. Here's what each one comes to, based on Google's own pages, checked on January 1, 2027.

We make PulseARR, a paid analytics tool for SaaS, so we'd gain if you decided free wasn't good enough. For plenty of readers it is, and we'll say so where that's true.

## Google Analytics pricing at a glance

| Version | Price | Made for |
|---|---|---|
| Google Analytics (standard) | Free | Nearly everyone |
| Google Analytics 360 | No public price, sold through sales | Large companies with very high traffic |

## What you get for free

The free version is the whole product, more or less. You get all the standard reports, custom explorations, funnels, audiences, the Google Ads connection and the export to BigQuery. You can add as many teammates as you want.

What changes with size is how much detail you can keep and how large a question you can ask. These are the limits that come up most, from [Google's comparison of the two versions](https://support.google.com/analytics/answer/11202874):

| Limit | Free | Analytics 360 |
|---|---|---|
| Detailed data kept | Up to 14 months | Up to 50 months |
| Events in one exploration before sampling | 10 million | 1 billion |
| Key events | 30 | 50 |
| Audiences | 100 | 400 |
| Daily export to BigQuery | 1 million events | Billions of events |
| Custom event dimensions | 50 | 125 |

Sampling means Google looks at part of the data and estimates the rest. It's fine for a trend, and less fine for an exact count.

Will you hit any of these? Let's do the math for a busy made-up SaaS with 60,000 visits a month and about 8 events in each. That's 480,000 events a month, or 16,000 a day. The daily export allows a million, so this company is using under 2% of it. You could grow sixty times over before that limit mattered.

There's an upper edge as well. Google calls a property "Large" once it collects [25 billion events in 31 days](https://support.google.com/analytics/answer/11198161), and shortens its detailed history to 2 months. If that's you, somebody at Google probably has your phone number.

## How much does Google Analytics 360 cost?

Google doesn't publish a price. Its [Analytics 360 page](https://marketingplatform.google.com/about/analytics-360/) has a "Talk to Sales" button, and it's also sold through partner companies.

Figures do circulate. One widely repeated number, attributed to a Google sales partner, is [about $50,000 a year](https://seline.com/blog/google-analytics-pricing) for up to 25 million events a month, with the price rising from there. Treat that as a rough guide from a third party. We couldn't confirm it on any Google page, and real contracts are negotiated.

You'll also see $150,000 a year in older articles. That was for the 360 version of Universal Analytics, which no longer exists.

What do companies get for it? Higher limits, mainly, along with fresher data, unsampled results and a service agreement with support. If you're reading an article to find out whether you need 360, you almost certainly don't. People who need it usually find out because a report told them it was sampled.

## The costs that don't show up on a bill

### 1. Setup time

Installing GA4 takes minutes. Making it useful takes longer, as somebody has to decide what counts as a sign-up, add those events and check that they work.

Here's a worked example with numbers we made up. Swap in your own:

| Job | Hours | At $60 an hour |
|---|---|---|
| Install, settings and checks | 2 | $120 |
| Plan and add 4 events | 6 | $360 |
| Build and explain one report | 3 | $180 |
| Upkeep, 1 hour a month for a year | 12 | $720 |
| **First year** | **23** | **$1,380** |

That's $115 a month, for a free tool. It isn't an argument against GA4, since every tool needs some of this. But a paid tool that needs fewer of those hours can turn out cheaper, and a free tool that nobody set up properly is the most expensive kind.

### 2. BigQuery, if you use it

Exporting your raw events is free on Google Analytics' side. BigQuery itself has a free sandbox with [10 GiB of storage and 1 TiB of queries a month](https://cloud.google.com/bigquery/docs/sandbox). Google says [a gigabyte holds roughly 600,000 events](https://support.google.com/analytics/answer/9358801), so the busy company above would add less than a gigabyte a month.

The sandbox has a catch: its tables are deleted after 60 days. To keep your history you'd turn on billing, and at this size the charge would be small. Streaming data in through the day costs extra, at $0.05 per gigabyte.

### 3. A consent banner

GA4 uses cookies, so many websites with European visitors need to ask permission. A banner tool may have its own monthly fee. The larger cost is the data, because people who say no are only partly counted. What the law asks of you depends on where you and your visitors are, so check with a lawyer.

### 4. The questions it can't answer

This one is hard to put a price on, and for a SaaS it may be the biggest. GA4 will tell you that LinkedIn ads brought 30 sign-ups. It won't tell you, without extra engineering, that 24 of those people canceled.

Say you spend $1,000 a month on that channel because the sign-ups look good. If it takes you four months to notice, the free tool has cost you $4,000. We made that example up, but the pattern is easy to fall into: you pay for what you can't see.

## When free is the right choice

We'd stay with the free version if:

- You run Google Ads. Nothing else connects to them in the same way.
- You sell products once. A purchase event gives you most of what you need.
- You're early, with little revenue to measure.
- You or a colleague already know your way around it.

If free is the point and GA4 is too much, other companies have free plans as well. Our guide to [free website analytics](#free-website-analytics) goes through them.

## When paying for something else makes sense

There are three good reasons, and they lead to different tools.

**You want it to be simple.** Plausible starts at $9 a month for 10,000 pageviews, and Fathom at $15 for 100,000. Each fits on one page and works without cookies. They're in our list of [Google Analytics alternatives](#best-google-analytics-alternatives).

**You want revenue by channel.** PulseARR reads your Stripe subscriptions and shows the new MRR each channel brought. It's free for your first 2,500 events, then $9 a month for 10,000 and $19 for 100,000, with the full list on [our pricing page](https://pulsearr.com/pricing/). It only reads Stripe, so it's no use if you're paid another way.

**You need to study how people use your product.** That's product analytics, and tools such as PostHog and Mixpanel have large free plans of their own.

You can also keep GA4 and add one of these. Since GA4 is free, the only thing it costs you to keep is one more script on the page.

## FAQs

### Is Google Analytics free for commercial use?

Yes. Businesses can use the standard version for free, and most do. You agree to Google's terms, which include rules on privacy notices and on not sending personal details.

### How many visits are free in GA4?

There's no published limit on visits. Google describes property sizes in billions of events a month, and the practical limits are on detailed history, sampling and exports.

### Will Google start charging for GA4?

We haven't seen Google announce any such plan. The free version helps sell Google Ads, so Google has a good reason to keep it that way.

### Is Google Tag Manager free as well?

Yes. It also has a 360 version for large companies, with no public price.

### How many websites can I track for free?

Google lets you create several properties in one free account, so a handful of websites is no problem. Each one can have its own settings and teammates.

## Work out your own number

Take the table of hours above, put in your own rate, and compare the total with a year of the tool you're considering. At $9 to $19 a month, a paid tool costs $108 to $228 a year, so it only needs to save you a few hours. If it won't, stay with Google Analytics and enjoy the price.
