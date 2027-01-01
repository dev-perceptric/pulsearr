---
title: Umami Review (2027): Cloud or Self-Hosted?
description: A plain Umami review covering the free plan, cloud prices, self-hosting, revenue and privacy, with who should use it and who will be happier elsewhere.
publish: 2027-03-02T13:13:00-05:00
---

Umami is an easy yes for a personal site, a side project or a small company with a developer around. The free hosted plan is generous, the software is free to run yourself, and it does far more than its plain look suggests. The people it suits least are those who need long history for free, and subscription companies that want to know where their recurring revenue comes from.

We should say how we know. This review is based on Umami's website, its docs and its public demo, checked on January 1, 2027. We haven't run Umami on our own site. We also make PulseARR, which overlaps with it a little, so we have a reason to be picky. We've tried to point our pickiness at things you can verify.

## Umami in one minute

| | |
|---|---|
| What it is | Cookie-free website and product analytics |
| License | MIT, which lets you use and change it freely |
| Hosted plans | Free, then $20 or $200 a month |
| Self-hosted | Free, with PostgreSQL |
| Trial | 14 days on paid plans |
| Strongest at | Price, privacy, and features for self-hosters |
| Weakest at | History on the free plan, and subscription revenue |

## What you see when you log in

![Umami's traffic overview, filtered to visitors from Google](images/umami.webp)

The overview has the numbers you'd expect: visitors, visits, pageviews, bounce rate and time on site, with sources and pages below. Click a source and the page filters to those visitors. You can look at [Umami's own live stats](https://eu.umami.is/share/LGazGOecbDtaIwDr/umami.is) without an account, which is the quickest way to judge whether the style suits you.

Then there's the menu, and this is where Umami has changed. A few years of steady releases have added:

- **Funnels,** which show how many people get through a series of steps
- **Journeys,** the common paths through your site
- **Retention,** or how many visitors come back later
- **Sessions,** a list of individual visits with each page they saw
- **Performance and errors,** for slow pages and broken scripts
- **AI traffic,** a report added in December 2026 for visits that come from AI assistants

All of these are on the free hosted plan. That's unusual. Many competitors keep funnels for their middle or top plan.

If you only want a visitor count, the extra screens may feel like clutter. You can ignore them, and nothing breaks.

## The cloud version

Umami Cloud means the company runs it. You sign up, paste a script, and you're done.

| | Hobby | Pro | Business |
|---|---|---|---|
| Price a month | $0 | $20 | $200 |
| Events a month | 100,000 | 1 million | 10 million |
| Websites | 1 | Up to 20 | No limit |
| History | 6 months | 2 years | 5 years |
| Team members | Just you | 10 | No limit |
| Email reports, API, imports from Stripe and others | No | Yes | Yes |
| Replays and heatmaps | No | No | Yes |

The prices come from [Umami's pricing page](https://umami.is/pricing). Extra events cost $3 per 100,000 on Pro. You can set a monthly budget, and Umami stops recording when you reach it, so a viral post can't surprise you with a bill.

Two details deserve attention.

**Going over on Hobby pauses collection.** You don't get charged, which is kind. You do get a hole in your data for the rest of the month.

**Stored properties count as events.** Say you record a "signed up" event with the plan, country and button color. That's one event plus three properties, so four from your allowance. Here's how it adds up for a made-up app:

| What happens in a month | Times | Counts as |
|---|---|---|
| Pageviews | 60,000 | 60,000 |
| "Feature used" with 2 properties | 15,000 | 45,000 |
| "Signed up" with 3 properties | 500 | 2,000 |
| **Total** | 75,500 | 107,000 |

That app would expect to fit in 100,000 and wouldn't. Dropping one property from "feature used" takes off 15,000 and brings it back under.

## The self-hosted version

This is where Umami is most generous. Your own copy has no event limit, no time limit on history, and it includes teams, replays and heatmaps, the same features that cost $200 a month in the cloud. What stays in the cloud is email reports, the streaming API, and the connections to Google Search Console, Google Ads and payment tools. Umami keeps [a comparison of the two](https://docs.umami.is/docs/cloud).

You'll need PostgreSQL 12.14 or newer and either Docker or Node.js. With Docker, the database comes in the same file.

Plan for these jobs, because the software won't do them for you:

1. **Change the default password.** It's `umami`, for the user `admin`, and it's printed in the guide.
2. **Add HTTPS.** Put a web server such as Caddy in front.
3. **Back up the database** every night, and practice restoring it once.
4. **Update.** It's two commands:

```
docker compose pull
docker compose up --force-recreate -d
```

Database changes run when the new version starts. Take a backup first, since that's the moment things can go wrong.

Turn on replays with a plan too. A recording takes far more space than a pageview, and nobody is going to send you a warning before the disk fills up.

## How it handles privacy

Umami sets no cookies. It [makes a visitor code](https://docs.umami.is/docs/metric-definitions) from the website, the IP address and the browser details, and mixes in a secret value that changes once a month by default. The same person next month looks like a new visitor.

To its credit, Umami's docs say plainly that this isn't a promise of anonymity. They also mention that people who share a network and the same kind of browser can be merged into one visitor. So an office of 30 on identical laptops may look smaller than it is.

If you use heatmaps, replays or `umami.identify()`, you're collecting more than the basic setup does, and the privacy question changes with it. A privacy lawyer can tell you what your visitors need to be told.

## How it handles money

There are two ways to see revenue.

**Send it yourself.** On any plan, an event can carry an amount and a currency. That's fine for a shop where each order happens once.

**Import it.** On Pro and Business, Umami [reads payments and refunds](https://docs.umami.is/docs/cloud/payment-providers) from Stripe, Paddle, Lemon Squeezy, Dodo, Polar and WooCommerce every hour. It starts from the day you connect, so older payments won't appear. To link a payment to a visitor, you need to send the same user ID to both Umami and your payment tool.

![Umami's page about its Search Console, Google Ads and payment connections](images/umami-integrations.webp)

Its attribution report then gives credit to the first click or the last click.

What you won't find described is MRR, churn or lifetime value. A yearly plan shows up as one large payment, and eleven months of silence follow. If subscriptions are your business, that makes channels hard to compare. Our own tool exists for that gap, and [PulseARR next to Umami](#pulsearr-vs-umami) shows a worked example.

## Pros and cons

**What's good**

- A free hosted plan that's useful for a real website
- 1 million events for $20, far below most rivals at that size
- Nearly every feature on your own server for nothing
- Clear docs, including the awkward parts
- An MCP server, so an AI assistant can read your stats (on Pro, or self-hosted once you switch it on)

**What's not so good**

- 6 months of history on the free plan rules out comparing one year with the next
- A big step from $20 to $200 if replays or heatmaps are the only thing you want
- No email reports when you host it
- No yearly discount on Pro or Business
- Monthly visitor codes, so long buying decisions get cut into pieces

## Who should use it, and who shouldn't

**Use the free cloud plan** if you have one site with fewer than 100,000 events and only look at recent months.

**Use Pro** if you have several sites, or one busy site. Above 200,000 pageviews it's hard to find a better price.

**Host it yourself** if you already run servers, want replays for free, or must keep visitor data in-house.

**Look elsewhere** if you'd like a one-page report for a team that isn't technical. Plausible does that better, and we've [compared the two](#umami-vs-plausible). Look elsewhere too if your questions are about Google Ads at scale, where Google Analytics has the closer connection.

## FAQs

### Is Umami good enough to replace Google Analytics?

For most small websites, yes. You'll have sources, pages, campaigns, goals and funnels. You'd miss Google's ad audiences and its free BigQuery export.

### Is Umami safe to self-host?

It's open source and widely used, and its safety depends on you as well. Keep it updated, change the default login, use HTTPS, and don't leave the database open to the internet.

### Does Umami slow down a website?

Its tracking script is small, so the effect should be tiny. Session replay needs more, so switch that on only where you'll watch the recordings.

### What happens to my data if I cancel?

You can export it from Umami Cloud as CSV files. Do that before you cancel, and open one of the files to make sure it has what you expect.

## Our verdict

Start on the free hosted plan, even if you intend to host it later. You'll find out in a week whether you like Umami, without having set up a server to learn it. If you do, moving to your own machine or to Pro is the easy part. And if you find yourself wondering why none of the charts mention churn, our list of [Umami alternatives](#umami-alternatives) has a few that do.
