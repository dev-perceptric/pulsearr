---
title: 9 Best Matomo Alternatives in 2027
description: Compare 9 Matomo alternatives by who runs the server, who does the updates and what you pay, so you can spend less time looking after analytics.
publish: 2027-02-11T16:39:00-05:00
---

"The update failed and the reports have been empty since Thursday." If you've sent or received a message like that, you probably know why you're here.

Matomo is a deep and trustworthy tool. It's also one that somebody has to look after, whether that means updates and database backups on your own server or a growing bill in the cloud. So this list begins with upkeep. For each tool, we say who runs the server, who installs the updates, and what you'd give up to have fewer jobs.

Our own product, PulseARR, is at number 5. We've placed it there because it only replaces Matomo for subscription businesses on Stripe. Prices and features were taken from each company's own website and checked on January 1, 2027.

## How much looking after does each one need?

| Tool | Who runs the server | Who does updates | Your monthly upkeep |
|---|---|---|---|
| Matomo On-Premise | You | You | An hour or so |
| Matomo Cloud | Matomo | Matomo | None |
| Plausible, Fathom, Simple Analytics, Pirsch, PulseARR | The company | The company | None |
| Google Analytics | Google | Google | None, apart from settings |
| PostHog | The company | The company | None, apart from watching usage |
| Umami, Rybbit | You, or the company | You, or the company | Half an hour if you host it |

The hour is our estimate for updates, backups and small problems. You may have noticed the second row. If the server is your only complaint, [Matomo's own cloud](https://matomo.org/pricing/) fixes it, keeps every report you know, and starts at $26 a month for 50,000 hits. It's the least work of anything on this page, because there's nothing to relearn.

Leave Matomo altogether if one of these is also true:

- You open three reports out of fifty.
- New colleagues never learn it.
- You pay for plugins that only one person uses. Once a fifth person needs access, [funnels jump from $239 to $1,859 a year](https://plugins.matomo.org/Funnels).
- You've turned off cookies, and half the reports you kept it for no longer work.

## The 9 best Matomo alternatives in 2027

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Plausible | A report nobody needs to be taught | 30-day trial | $9 a month |
| Fathom | Many sites and no limits on people | 7-day trial | $15 a month |
| Umami | Staying self-hosted with less to maintain | Self-host, or 100,000 events a month | $20 a month |
| Pirsch | European hosting on a small budget | 30-day trial | $6 a month |
| PulseARR | SaaS companies on Stripe | 2,500 events in total | $9 a month |
| Google Analytics | Google Ads, at no cost | Free | Sales only |
| PostHog | Recordings and funnels for product teams | 1 million events a month | Pay for what you use |
| Rybbit | Replays and funnels on your own server | Self-host, or a 7-day trial | $19 a month |
| Simple Analytics | Collecting nearly nothing | Free plan for 5 sites | $20 a month |

### 1. Plausible

**Best for:** A report nobody needs to be taught
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's public dashboard for its own website](images/plausible.webp)

Plausible is close to the opposite of Matomo. There's one page. Sources, top pages, countries and goals are all on it, and clicking any of them filters the rest. Training a colleague takes about as long as making tea.

**Upkeep:** none. Plausible runs it on servers in the EU, which is often the reason people chose Matomo in the first place. You can also host a smaller version yourself, though that puts you back where you started.

What you get:

- Goals, scroll depth and Search Console data (Starter)
- Emailed and Slack reports (Starter)
- Shared links for 3 people (Growth)
- Funnels, journeys and revenue (Business)

What you'd miss from Matomo:

- The visitor log. Plausible only shows totals.
- Heatmaps, recordings and A/B tests.
- Returning visitors over weeks, since its visitor code changes each day.

It can import your Matomo history from CSV files, so the old numbers don't have to disappear.

Overall, this is where most small teams leaving Matomo will be happiest.

#### Plausible pricing

- **Starter:** $9 a month, one site
- **Growth:** $14 a month, 3 sites
- **Business:** $19 a month, 10 sites

Prices are for 10,000 pageviews. At 100,000 they're $19, $29 and $39. See [Plausible's pricing](https://plausible.io/#pricing).

### 2. Fathom Analytics

**Best for:** Many sites and no limits on people
**Pricing:** From $15 a month, with a 7-day free trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's public demo dashboard](images/fathom.webp)

Do you look after thirty school websites, or a folder full of client projects? Fathom lets 50 sites share one plan, adds unlimited teammates, and doesn't hide any feature behind a higher price.

**Upkeep:** none. There's no self-hosted version to tempt you.

What you get on every plan:

- A live view with no cookies
- Events that can carry an amount
- Search Console data
- Import from Google Analytics
- History for as long as you stay

What you'd miss from Matomo:

- Segments with many conditions, and custom reports.
- German hosting. Fathom processes EU visitors within the EU and then [stores the reports in the US](https://usefathom.com/data), so ask your data protection officer first.
- Any way to look at one visit.

Overall, it's a cheerful choice for agencies and anyone with more websites than patience.

#### Fathom pricing

$15 a month covers 100,000 pageviews, $25 covers 200,000 and $45 covers 500,000. See [Fathom's pricing](https://usefathom.com/pricing).

### 3. Umami

**Best for:** Staying self-hosted with less to maintain
**Pricing:** Free to self-host, or from $20 a month in the cloud
**Website:** [umami.is](https://umami.is/)

![Umami's traffic overview, filtered to visitors from Google](images/umami.webp)

Maybe the server was never the problem. Maybe it was PHP versions, plugin licenses and the hourly report job. Umami has none of those. It's one app and one PostgreSQL database, and an update is two Docker commands.

**Upkeep:** some, if you host it. You'll still need backups and HTTPS.

What you get, free on your own server:

- Funnels, journeys and retention
- Session replays and heatmaps
- Page speed and error reports
- Teams and an API

What you'd miss from Matomo:

- Product and cart reports
- Scheduled email reports, which only Umami's cloud sends
- The tag manager

Funnels, heatmaps and visitor paths would cost $607 a year as Matomo plugins ($239, $269 and $99). Here they come with the download.

Overall, it's the best swap for anyone who likes owning the data and dislikes the chores. We go deeper in [Umami vs Matomo](#umami-vs-matomo).

#### Umami pricing

- **Self-hosted:** free
- **Hobby cloud:** free for 1 website and 100,000 events a month
- **Pro cloud:** $20 a month for 1 million events

See [Umami's pricing](https://umami.is/pricing).

### 4. Pirsch

**Best for:** European hosting on a small budget
**Pricing:** From $6 a month, with a 30-day free trial
**Website:** [pirsch.io](https://pirsch.io/)

![Pirsch's live demo](images/pirsch.webp)

Some organizations picked Matomo Cloud because the data stays in Germany. Pirsch is made and hosted in Germany as well, and it starts at $6 a month.

It doesn't use cookies. For developers, it can also record visits from your server, with no script in the page at all.

**Upkeep:** none. Self-hosting is only offered on its enterprise plan.

What you get:

- Events, goals and single sessions (Standard)
- 50 websites and unlimited people (Standard)
- Funnels, and A/B test results by segment (Plus)
- Your own branding (Plus)

What you'd miss from Matomo:

- Heatmaps and recordings
- Following someone past one day, because its visitor code is replaced daily
- A large community and a shelf of plugins

Overall, it's a quiet, sensible tool for small European companies.

#### Pirsch pricing

- **Standard:** $6 a month for 10,000 page views, $12 for 100,000
- **Plus:** $12 a month for 10,000 page views, $27 for 100,000

Tax is extra. See [Pirsch's pricing](https://pirsch.io/pricing).

### 5. PulseARR

**Best for:** SaaS companies on Stripe
**Pricing:** Free for your first 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![The PulseARR overview, with visitors and new MRR together](images/pulsearr-overview.webp)

Matomo's ecommerce reports were made for orders. If you sell a subscription, the order is only the beginning, and what you'd like to know is which channel brings people who are still paying next year.

PulseARR reads your subscriptions from Stripe and shows new MRR, churned MRR and retention for every channel, campaign and first page.

**Upkeep:** none. We run it, and it compares its totals with Stripe every night.

What you get on every plan:

- 17 subscription metrics, including lifetime value by channel
- Each customer's path from first visit to payment
- A live feed of payments and cancellations
- Up to 20 websites and your whole team

What you'd miss from Matomo:

- Self-hosting, open code and cookie-free tracking
- Funnels, heatmaps, recordings and A/B tests
- Any credit model besides first visit
- Payment tools other than Stripe

Overall, it replaces the revenue half of Matomo for a SaaS company, and leaves the behavior half behind. The [PulseARR and Matomo comparison](#pulsearr-vs-matomo) has a worked example.

#### PulseARR pricing

- **Free:** 2,500 events in total, one website
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000

See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 6. Google Analytics

**Best for:** Google Ads, at no cost
**Pricing:** Free
**Website:** [marketingplatform.google.com](https://marketingplatform.google.com/about/analytics/)

![Google Analytics, as shown on Google's own website](images/google-analytics.webp)

It may feel odd to find it here, since many people moved to Matomo to get away from Google. But if your reason has faded and your ad budget has grown, going back is allowed.

Google Analytics has funnels, paths and ecommerce reports, and it shares audiences and conversions with Google Ads.

**Upkeep:** no server, though settings take attention. Detailed data goes back 2 or 14 months, so raise that on the first day.

What you get for free:

- Explorations with funnels and paths
- Ecommerce reports
- Audiences for Google Ads
- An export of raw events to BigQuery

What you'd miss from Matomo:

- Choosing where the data is kept
- A full record of single visits
- Support from a person

Overall, it's the practical option when Google Ads is where your customers come from.

#### Google Analytics pricing

It's free, and large companies can ask about Analytics 360. We compare the two in [Matomo vs Google Analytics](#matomo-vs-google-analytics).

### 7. PostHog

**Best for:** Recordings and funnels for product teams
**Pricing:** Free for 1 million events a month, then pay for usage
**Website:** [posthog.com](https://posthog.com/)

![PostHog's web analytics page](images/posthog.webp)

Matomo Cloud includes 150 recordings a month. PostHog's free plan includes 5,000, next to funnels, experiments, surveys and feature flags. If you kept Matomo for watching how people use things, that's a large step up.

**Upkeep:** no server, but keep an eye on usage. You can set a spending limit for each product, and it's worth doing before you invite the team.

What you get, each with a free monthly amount:

- Web and product analytics
- Session recordings
- Experiments and feature flags
- Surveys

What you'd miss from Matomo:

- Simple reports for people outside the product team
- A fixed price
- Ecommerce reports that work out of the box

Overall, it's an excellent home for developers building an app, and a confusing one for a communications office.

#### PostHog pricing

The free plan has one project and keeps a year of data. Pay-as-you-go keeps the free amounts and charges for the rest. See [PostHog's pricing](https://posthog.com/pricing).

### 8. Rybbit

**Best for:** Replays and funnels on your own server
**Pricing:** Free to self-host, or from $19 a month in the cloud
**Website:** [rybbit.com](https://rybbit.com/)

![Rybbit's dashboard, as shown on its homepage](images/rybbit.webp)

Rybbit is a younger open source project with a bright, modern dashboard. Replays, funnels, journeys and user profiles are all there, with no cookies by default.

**Upkeep:** some, if you host it. A script does most of the install, and another handles updates. Its guide suggests 2 GB of memory and a domain name.

What you get:

- Funnels, goals, journeys and retention
- User profiles and single sessions
- Error tracking
- Session replays, free when self-hosted and on Pro in the cloud

What you'd miss from Matomo:

- Ecommerce and revenue reports
- Email reports, when you host it yourself
- Two decades of plugins and documentation

Overall, give it a look if Matomo feels dated and you're happy to grow with a newer project.

#### Rybbit pricing

- **Self-hosted:** free
- **Standard:** $19 a month for 100,000 pageviews, 5 websites and 3 people
- **Pro:** $39 a month for the same traffic, with replays

See [Rybbit's pricing](https://www.rybbit.com/pricing).

### 9. Simple Analytics

**Best for:** Collecting nearly nothing
**Pricing:** Free plan available, paid from $20 a month
**Website:** [simpleanalytics.com](https://www.simpleanalytics.com/)

![Simple Analytics shares its own stats in public](images/simple-analytics.webp)

Matomo lets you switch off cookies, shorten IP addresses and delete logs until very little is left. Simple Analytics starts there. It has no cookies and no visitor code, so there are few settings to get wrong.

**Upkeep:** none, and that includes the privacy settings.

What you get:

- A single dashboard for up to 5 sites (Free)
- Events and goals (Simple)
- 3 years of history (Simple)

What you'd miss from Matomo:

- A count of people. It counts visits instead.
- Almost every detailed report.
- Free seats for colleagues, as each extra person is $20 a month.

Overall, it suits charities, writers and public projects that would rather not hold visitor data.

#### Simple Analytics pricing

- **Free:** 5 websites with one month of history
- **Simple:** $20 a month for 100,000 pageviews

See [Simple Analytics' pricing](https://www.simpleanalytics.com/pricing).

## Before you switch: keep what you have

Matomo holds years of your history, and it's a shame to lose it. This order works well:

1. **List the reports you opened last month.** Matomo's menu is long, and your list won't be. It's your shopping list for the new tool.
2. **Install the new tool and leave Matomo running.** Give it a month, so you can see how differently they count.
3. **Export yearly and monthly totals** for visits, sources and top pages. A spreadsheet is enough for most people.
4. **Back up the database** and put the file somewhere safe before you turn off the server.
5. **Cancel plugin renewals.** They're billed yearly, so check the dates early.

## FAQs

### What is the closest thing to Matomo without a server?

Matomo Cloud, since it's the same software. Among other companies, PostHog has the widest feature list and Plausible has the closest match on European hosting.

### Is there a free alternative to Matomo?

Umami and Rybbit are free to host yourself, and they include features Matomo sells as plugins. For a hosted tool, Umami's free plan covers one site and 100,000 events a month.

### Which Matomo alternative is best for a government or public website?

Ask two things first: where the data must be stored, and whether visitors must be asked for consent. Plausible and Pirsch keep data in the EU and use no cookies. If self-hosting is required, Umami is the lighter option. Your legal team should confirm the choice.

### Can I run an alternative beside Matomo?

Yes, for as long as you want. Two scripts on one page don't interfere with each other.

## Start with one report

Think of the Matomo report you'd miss most. Then open the public demo of your first choice here and look for it. If you find it within a minute, start the trial. If you can't, try the next tool. And if the report you'd miss is revenue by channel, and your revenue comes from Stripe subscriptions, have a look at [the PulseARR demo](https://app.pulsearr.com/demo).
