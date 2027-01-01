---
title: 9 Best Umami Alternatives in 2027
description: 9 Umami alternatives split into hosted tools and tools you run yourself, with prices, limits and the reason to pick each one, so you can skip half.
publish: 2027-01-27T17:03:00-05:00
---

Do you want to run a server, or not? Answer that one question and you can skip about half of this page, because the tools that replace Umami fall neatly into two groups.

If you're leaving Umami because looking after it has become a chore, go to the hosted list. If you like having the data on your own machine and only want different features, jump to the self-hosted list. And if you're on Umami's free cloud plan and have outgrown it, either list could work, so there's a small cost table below to help.

We make PulseARR, which is the first tool here, so please weigh that pick with care. It only makes sense for one kind of business, and we'll say which. Prices and features come from each company's own website and were checked on January 1, 2027.

## Before you go: what Umami does now

Umami has changed a lot, and one common reason for leaving may be out of date. Its cloud version can now [import payments from Stripe, Paddle and four other providers](https://docs.umami.is/docs/cloud/payment-providers) on the Pro plan, so you don't have to send each sale by hand. It also added a report for visitors from AI assistants in December 2026.

These are the reasons that still hold:

- **The free plan is small in two ways.** It covers one website and keeps 6 months of data, so you can't compare this spring with last spring.
- **Extra details use up your allowance.** Umami counts every stored property as an event. A sign-up event with three properties counts as four.
- **Replays and heatmaps cost $200 a month in the cloud.** They're free when you host Umami yourself, and that's a big jump if you don't want to.
- **You're tired of being the IT department.** Updates, backups and disk space are your job on a self-hosted copy.
- **Payments don't become MRR.** You'll see money coming in. You won't see monthly recurring revenue, churn or which channel's customers stay.

## What you'd pay for a small team

Say you have 3 websites, 3 people and 100,000 pageviews or events a month. Here's the monthly price for each hosted option that publishes one:

| Tool | Plan you'd need | Monthly price |
|---|---|---|
| Fathom | 100,000 pageviews | $15 |
| PulseARR | Analytics | $19 |
| Rybbit | Standard | $19 |
| OpenPanel | 100,000 events | $20 |
| Umami | Pro | $20 |
| Plausible | Growth | $29 |
| Matomo | Cloud | $42 |
| Simple Analytics | Simple, with 2 extra users | $60 |

Umami's Pro plan actually covers 1 million events for that $20. So if your traffic is growing and price is the worry, staying may be the cheapest move of all.

## The 9 best Umami alternatives at a glance

| Tool | Who runs it | Best for | Paid plans start at |
|---|---|---|---|
| PulseARR | Hosted | New MRR by channel for a Stripe SaaS | $9 a month |
| Plausible | Hosted, or a smaller version on your server | A calm report anyone can read | $9 a month |
| Fathom | Hosted | Lots of sites, one price | $15 a month |
| Simple Analytics | Hosted | Collecting the least data possible | $20 a month |
| PostHog | Hosted | Product questions after sign-up | Pay for what you use |
| Matomo | Either | The widest set of reports | $26 a month in the cloud |
| Rybbit | Either | The closest feel to Umami, with replays | $19 a month in the cloud |
| OpenPanel | Either | Profiles and retention with no locked features | $2.50 a month in the cloud |
| GoatCounter | Either | A personal site on a tiny machine | No paid plan |

## Hosted alternatives: someone else runs the server

### 1. PulseARR

**Best for:** SaaS companies that charge through Stripe
**Pricing:** Free for your first 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![Channels in the PulseARR live demo, with new MRR beside each one](images/pulsearr-channels.webp)

PulseARR is for the moment when "which post got the most visitors?" turns into "which post got us customers who pay every month?"

You connect Stripe with read-only access and add one script. Each customer is matched to the first visit that brought them, and every channel gets its own new MRR, churned MRR and number of customers who stayed. MRR means monthly recurring revenue, so a $1,200 yearly plan counts as $100.

Umami credits an imported payment to the customer's most recent visit in the past 90 days. PulseARR credits the first visit. For a subscription with a two-week trial, the first visit is usually the one you paid to get.

What you get on every plan:

- New and churned MRR by channel, campaign, first page and country
- 17 subscription metrics, with a nightly check against Stripe
- Each person's path from first page to first payment
- An MCP server, so Claude or ChatGPT can read your numbers

What you'd give up:

- There's no version to host yourself, and the code isn't open.
- It uses first-party cookies. The script can wait for consent.
- It has no funnels, replays or heatmaps.
- It's in private beta, so there may be a short wait.

Overall, it's the right swap if Stripe is where your money comes in. For a blog, a shop or a client site, keep reading.

#### PulseARR pricing

- **Free:** 2,500 events in total, on one website
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000, $69 for 1 million

Up to 20 websites and your whole team are included. See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 2. Plausible

**Best for:** A calm report you can share with anyone
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's public dashboard for its own website](images/plausible.webp)

Plausible feels like Umami with fewer menus. The main page shows sources, pages, countries and goals together, and a colleague who has never opened an analytics tool can read it.

It's also made and hosted in the EU, which can settle a privacy conversation quickly. Your history stays for as long as you subscribe, where Umami's Pro plan keeps two years.

Main features:

- Goals, custom events and scroll depth (Starter)
- Google Search Console data on the dashboard (Starter)
- Shared links and 3 team members (Growth)
- Funnels, user journeys and revenue (Business)

Worth knowing:

- Umami gives you funnels for free. Here they start on Business, at $19 a month for 10,000 pageviews.
- Someone who visits on Monday and Thursday counts as two visitors, because Plausible's visitor code changes daily. Umami's lasts up to a month by default.

Overall, pick Plausible when other people need to read the report too. Our [Umami and Plausible comparison](#umami-vs-plausible) goes through the differences one by one.

#### Plausible pricing

- **Starter:** $9 a month for one site
- **Growth:** $14 a month for 3 sites
- **Business:** $19 a month for 10 sites

These cover 10,000 pageviews. See [Plausible's pricing](https://plausible.io/#pricing).

### 3. Fathom Analytics

**Best for:** Many websites on one short bill
**Pricing:** From $15 a month, with a 7-day free trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's public demo dashboard](images/fathom.webp)

Fathom is the pick for people who own a dozen small domains. One plan covers 50 sites, every feature and as many teammates as you like, and the only thing that changes the price is traffic.

Umami's Pro plan stops at 20 sites and 10 people before add-ons. Fathom's first step allows 50 sites for $5 less, with a tenth of the event allowance. So count your pages before you choose.

Main features, all on every plan:

- A live dashboard without cookies
- Events that can carry a money value
- Import from Google Analytics
- Data kept for as long as you're a customer

Worth knowing:

- You'll need a card for the trial, and it lasts a week.
- There are no journeys or visitor profiles, which Umami does have.

Overall, it's a good trade for freelancers and serial project starters: less depth, far less to think about.

#### Fathom pricing

- **100,000 pageviews:** $15 a month
- **200,000 pageviews:** $25 a month
- **500,000 pageviews:** $45 a month

See [Fathom's pricing](https://usefathom.com/pricing).

### 4. Simple Analytics

**Best for:** Collecting the least you can
**Pricing:** Free plan available, paid from $20 a month
**Website:** [simpleanalytics.com](https://www.simpleanalytics.com/)

![Simple Analytics shares its own stats in public](images/simple-analytics.webp)

Umami turns an IP address and browser details into a scrambled visitor code. Simple Analytics doesn't create a visitor code at all. It counts visits, and [explains openly](https://docs.simpleanalytics.com/explained/unique-visits) that it can't tell you how many separate people those were.

That's a limit if you love retention charts. It's a relief if your lawyer, your users or your own conscience would prefer you knew less.

Main features:

- A one-page dashboard for 5 websites (Free)
- Events and goals (Simple)
- 3 years of history (Simple)

Worth knowing:

- The free plan shows the last month and asks you to display a badge.
- Each extra person costs $20 a month, so teams feel it quickly.

Overall, it's best for one careful person with a few sites.

#### Simple Analytics pricing

- **Free:** 5 websites, one month of history
- **Simple:** $20 a month for 100,000 pageviews and one user

See [Simple Analytics' pricing](https://www.simpleanalytics.com/pricing).

### 5. PostHog

**Best for:** Questions about what people do in your product
**Pricing:** Free for 1 million events a month, then pay for usage
**Website:** [posthog.com](https://posthog.com/)

![PostHog's web analytics page](images/posthog.webp)

Umami has been adding product reports, such as retention and cohorts. If those are the ones you open most, PostHog is where that road leads.

It covers events, recordings, feature flags (switches that turn a feature on for some users) and surveys. The free allowance is ten times Umami's free plan, and it includes 5,000 recordings a month.

Main features, each with a free monthly amount:

- Web and product analytics
- Session replay
- Feature flags and experiments
- Surveys

Worth knowing:

- It's built for developers, and a marketer may feel lost for the first week.
- The bill depends on usage after the free part, so set a billing limit on day one.

Overall, choose it when your website is the front door and the product is what you need to study.

#### PostHog pricing

- **Free:** 1 project and one year of data
- **Pay-as-you-go:** the same free amounts, then a charge per event

See [PostHog's pricing](https://posthog.com/pricing).

## Self-hosted alternatives: you run it

All four of these also have a hosted option, so you can change your mind later. Each one needs updates and backups, and it helps to decide now who'll do them.

### 6. Matomo

**Best for:** Teams that keep asking "can it also do this?"
**Pricing:** Free core to host yourself, or from $26 a month in the cloud
**Website:** [matomo.org](https://matomo.org/)

![The Matomo live demo](images/matomo.webp)

Moving from Umami to Matomo is moving from a bicycle to a van. It carries much more, and it takes more care to drive.

Ecommerce reports, a tag manager, custom dashboards and a visitor log are all in the free core. It runs on PHP and MySQL, which plenty of ordinary web hosts already provide, so you may not need Docker at all.

Main features:

- Goals, segments and ecommerce (free core)
- Scheduled email reports, which self-hosted Umami lacks (free core)
- Funnels, heatmaps and recordings (paid plugins, or included in the cloud)

Worth knowing:

- Umami includes funnels, replays and heatmaps for free when you self-host. With Matomo, [funnels start at $239 a year and heatmaps at $269](https://plugins.matomo.org/premium).
- It uses cookies until you turn them off.

Overall, go this way when reports have to satisfy a manager, an auditor or a public body.

#### Matomo pricing

- **On-Premise:** free core, paid plugins
- **Cloud:** $26 a month for 50,000 hits, $42 for 100,000, before tax

See [Matomo's pricing](https://matomo.org/pricing/).

### 7. Rybbit

**Best for:** Umami's ease with a livelier dashboard
**Pricing:** Free to self-host, or from $19 a month in the cloud
**Website:** [rybbit.com](https://rybbit.com/)

![Rybbit's dashboard, as shown on its homepage](images/rybbit.webp)

Rybbit is the alternative most likely to feel familiar. It's open source, cookie-free and covers nearly the same list: funnels, journeys, retention, user profiles and errors.

It does ask for a slightly different setup. Rybbit's guide suggests a server with at least 2 GB of memory and its own domain name, and its [comparison page](https://rybbit.com/docs/self-host-vs-cloud) puts setup at 30 to 120 minutes.

Main features:

- Funnels, journeys and retention
- Session replays, with no quota when you self-host
- A map and globe of recent visits
- An MCP server for AI assistants

Worth knowing:

- Page speed reports, email reports, the bots page and Search Console data are cloud only. Umami gives self-hosters page speed.
- Revenue isn't among the features it lists.

Overall, try it if you enjoy Umami and want replays in the cloud for $39 a month instead of $200.

#### Rybbit pricing

- **Self-hosted:** free
- **Standard:** $19 a month for 5 websites and 3 people
- **Pro:** $39 a month with replays and no limit on websites or people

Cloud prices are for 100,000 pageviews. See [Rybbit's pricing](https://www.rybbit.com/pricing).

### 8. OpenPanel

**Best for:** User profiles and retention, with nothing held back
**Pricing:** Free to self-host, or from $2.50 a month in the cloud
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

If you've built an app, OpenPanel gives each user a profile and shows who comes back. The same features are in the free and paid versions, which saves you from reading a comparison table.

The hosted version starts lower than anything else on this page. At $2.50 for 5,000 events, it's a sensible way to test the idea before you put it on a server.

Main features, in both versions:

- Web and product analytics without cookies
- Funnels, cohorts and retention
- Session replay
- Revenue, if a developer sends each payment

Worth knowing:

- Plan for 4 GB of memory. Umami has one app and one PostgreSQL database, and OpenPanel runs more pieces than that.
- New releases reach self-hosters a little after the cloud.

Overall, it suits developers who'd use the product side every week.

#### OpenPanel pricing

- **Self-hosted:** free, with no event limit
- **Cloud:** $2.50 a month for 5,000 events, $20 for 100,000, $90 for 1 million

See [OpenPanel's pricing](https://openpanel.dev/pricing).

### 9. GoatCounter

**Best for:** A personal site and a quiet life
**Pricing:** Free, supported by donations
**Website:** [goatcounter.com](https://www.goatcounter.com/)

![GoatCounter's live demo](images/goatcounter.webp)

Perhaps Umami is already more than you need. GoatCounter shows pages, referrers, browsers and places, and then it stops.

One developer makes it. The hosted version is free for reasonable use, which he says includes personal sites and small to medium businesses. You can run it yourself, feed it server logs, or use an image instead of a script.

Main features:

- Visits per page, with campaigns and referrers
- No cookies, and about 3.5 KB of script
- Import from log files, and a full export

Worth knowing:

- No funnels, journeys, revenue or replays.
- You can't combine filters, such as Firefox users from one website.

Overall, it's a lovely choice for a blog, and a donation helps keep it that way.

#### GoatCounter pricing

Both versions are free. Read more on [GoatCounter's website](https://www.goatcounter.com/).

## How to choose in two minutes

Start at the top and stop at the first line that sounds like you:

1. **You sell subscriptions on Stripe and want to know which channel earns them.** PulseARR.
2. **Nobody wants to look after a server, and you have one to three sites.** Plausible.
3. **Nobody wants to look after a server, and you have many.** Fathom.
4. **You want replays on your own machine.** You may already have them. Umami added them in version 3.1, so update first.
5. **You need reports for other departments.** Matomo.
6. **You want a fresher take on the same idea.** Rybbit.

If you're still unsure which self-hosted tool fits your server, our list of [self-hosted analytics tools](#best-self-hosted-analytics-tools) compares memory and databases. And for a closer look at what you'd be leaving, here's our [Umami review](#umami-analytics-review).

## FAQs

### What is the best free alternative to Umami?

For a hosted tool, PostHog gives you 1 million events a month and GoatCounter is free for reasonable use. On your own server, Rybbit and OpenPanel are both free and include replays.

### Is there an Umami alternative without self-hosting?

Yes. Plausible, Fathom, Simple Analytics, PostHog and PulseARR are all hosted for you. Umami also has its own cloud version, which is free for one website and 100,000 events a month.

### Can I move my Umami data to another tool?

You can take it out. Umami Cloud exports your data as CSV files, and a self-hosted copy keeps everything in your own PostgreSQL database. Whether the next tool can read it is a separate question, so ask before you cancel. Running both for a month is the safer route.

### Does Umami show revenue?

Yes. You can send an amount with an event on any plan, and Pro can import payments from six providers. It reports money received and doesn't work out MRR or churn.

## Try one before you move anything

Pick your top choice and run it next to Umami for two weeks. Both scripts are small, so your visitors won't notice, and you'll learn more from ten real mornings with a dashboard than from any list.

If your choice is about revenue, the [PulseARR demo](https://app.pulsearr.com/demo) opens without an account. Go to Channels and sort by new MRR to see what Umami leaves out.
