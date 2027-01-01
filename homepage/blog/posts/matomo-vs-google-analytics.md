---
title: Matomo vs Google Analytics: Who Holds Your Data? (2027)
description: Matomo and Google Analytics report similar things. The real difference is who holds the data and what it costs you, so start with that.
publish: 2027-02-18T17:54:00-05:00
---

Put the two side by side and the reports look alike: visitors, sources, pages, goals, funnels. So the useful question isn't which one has more charts. It's whether you're comfortable with your visitors' data sitting in a Google account, under Google's terms, in return for a free tool.

If you are, Google Analytics is hard to beat for the price, and it's the natural choice if you buy Google Ads. If you aren't, or your customers or regulator aren't, Matomo gives you nearly the same reports with the data in your hands. It'll cost you either a monthly fee or a server to look after.

We make PulseARR, a third analytics tool, so of course we'd be pleased if you tried it. It only solves a narrow problem, though, so it stays out of the way until the end. Everything here was checked on January 1, 2027.

## The comparison in one table

| | Matomo | Google Analytics |
|---|---|---|
| Price | Free core on your server, or from $26 a month | Free, with a paid version for large companies |
| Where data is kept | Your server, or Matomo's cloud in Germany | Google's servers |
| Who can use the data | You | You, and Google for its own products if you allow it |
| Open source | Yes, except paid plugins | No |
| Google Ads | Can export conversions, with a paid plugin | Built in |
| Detail of single visitors | A full visit log | Limited |
| Sampling | None | In explorations above 10 million events |
| Detailed data kept | 24 months in the cloud, no limit on your server | Up to 14 months |
| Cookies | On by default, can be turned off | Yes, plus a mode that depends on consent |
| Support | Email on cloud and paid bundles | Help center and community |

## What "owning your data" means here

People say "data ownership" a lot, and it can mean several things. Three questions make it concrete.

### 1. Can the company use your data for itself?

With Google Analytics, that's up to a setting. Google's [data sharing page](https://support.google.com/analytics/answer/1011397?hl=en) explains that if you turn on "Google products & services", Google can use your data to improve its products, and it becomes an independent controller of that data under GDPR. If you turn every sharing option off, Google says the data is only used to provide and maintain Analytics.

You can check yours in a minute. Go to **Admin**, then **Account details**, and look at the boxes. Many people clicked through that screen years ago and couldn't tell you what they chose.

With Matomo on your server, the company never receives the data. On its cloud, Matomo says in its [data ownership page](https://matomo.org/100-data-ownership/) that you own all the rights and that it can't sell the data to others.

### 2. Can you get all of it out?

Google Analytics can send raw events to BigQuery, Google's data warehouse. It works well, but it needs setting up, and it starts from the day you switch it on. Older events don't come along.

With self-hosted Matomo, the data is already in your own MySQL database. You can query it, copy it or delete it today. The cloud lets you export as well.

### 3. What happens if the company changes its mind?

In 2023, Google replaced the old version of Analytics with the current one, and history didn't carry over. Plenty of teams lost years of comparisons. You can't refuse an update to a tool you don't run.

A self-hosted copy of Matomo keeps working as it is, for as long as your server does. You do miss security fixes if you stop updating it, so treat this as a safety net and not a plan.

## What each one costs

Google Analytics is free for nearly everyone. The hidden cost is time. It's a large program with its own vocabulary, and plenty of companies pay somebody to set it up.

Matomo's cloud is $26 a month for 50,000 hits, $42 for 100,000 and $204 for 1 million, before tax. Hosting it yourself is free for the core, then you add a server and any plugins you want, such as [funnels at $239 a year](https://plugins.matomo.org/Funnels) for up to 4 people.

So moving a site with 100,000 hits from Google to Matomo's cloud costs $504 a year. Ask yourself whether you'd pay about $1.38 a day for the data to stay out of Google's hands. Some people say yes before they finish the sentence. Others realize that they don't mind, and that's useful to know too.

## The reports

![The Matomo live demo](images/matomo.webp)

Matomo organizes things by report. You want entry pages, so you click Entry pages. It also lets you read individual visits, which is the best cure for a puzzling number.

![Google Analytics, as shown on Google's own website](images/google-analytics.webp)

Google Analytics has a smaller set of standard reports and a tool called Explore, where you build the rest. Explore is powerful, and it takes practice.

Some differences you'll feel in daily use:

- **Freshness.** Matomo refreshes today's reports every 15 minutes by default, and you can change that on your own server. Google says [processing can take 24 to 48 hours](https://support.google.com/analytics/answer/11198161?hl=en), though many numbers arrive sooner.
- **Missing rows.** Google hides some data when groups are so small that a person might be identified. Your totals and your rows may not add up.
- **Looking back.** In Google's explorations, detailed data goes back [14 months at most](https://support.google.com/analytics/answer/7667196?hl=en), and new properties need that switched on, since two months is the other choice. Its standard reports aren't affected.
- **Extras.** Matomo offers heatmaps, recordings and A/B tests. Google has none of them.
- **Predictions.** Google can model the visitors it can't see and predict who might buy. Matomo sticks to what it recorded.

## Advertising is Google's strong side

If you spend real money on Google Ads, think hard before you leave. Analytics can build an audience of people who viewed your pricing page and show them ads. It imports your costs, and it passes conversions back so the bidding improves.

Matomo can send conversions to ad networks through a plugin called Advertising Conversion Export, at $199 a year when you self-host. It doesn't build Google's audiences.

Some companies keep both for this reason: Google's own ads tag on the pages that ads lead to, and Matomo for everything else.

## Consent and privacy law

Neither tool makes you compliant by installing it. Google Analytics uses cookies, and in the EU and UK you'll generally need to ask first. Matomo can run without cookies and with very little data, and some countries exempt analytics set up that way. [Matomo's own guide](https://matomo.org/faq/how-do-i-use-matomo-analytics-without-consent-or-cookie-banner/) lists which ones, and it's careful to say where the answer is less clear, such as Germany.

If you have visitors in Europe, or work in health, finance or government, have a lawyer look at your plan before you commit to either.

## How to decide

Read these in order and stop when one fits.

1. **A law, contract or policy says the data can't go to Google.** Matomo, on your own server or its cloud.
2. **You spend a meaningful budget on Google Ads.** Keep Google Analytics.
3. **You have no budget and nobody to run a server.** Google Analytics, with the data sharing options off if you prefer.
4. **You have some budget and you're tired of Google's complexity.** Matomo won't feel much simpler. Look at the smaller [Google Analytics alternatives](#best-google-analytics-alternatives) first.
5. **You want deep reports and full control.** Matomo.

And if you sell subscriptions, neither one shows recurring revenue by channel. Both record a purchase when you send it, and then lose sight of renewals and cancellations. If you charge through Stripe, that's the gap [PulseARR](https://pulsearr.com/) fills. It can run beside either of them.

## FAQs

### Is Matomo as accurate as Google Analytics?

They count differently, so expect a gap. Matomo doesn't sample, and when you host it on your own domain some ad blockers may miss it. Google fills in some of what it can't see with estimates. Compare page views over the same week, and look into any difference above 10 to 15%.

### Can I use Matomo and Google Analytics together?

Yes. Two scripts can run on the same page without trouble. A month of overlap is a good idea if you're planning to switch.

### Can I bring my Google Analytics history into Matomo?

Matomo has an importer for it. You'll get daily totals and reports, and not single visits, because Google doesn't hand those over that way. Start early, as large sites can take a while.

### Does Matomo work with Google Tag Manager?

You can add the Matomo script through it. Matomo also includes its own tag manager if you'd like to leave Google's behind too.

## Start with the settings screen

Before you install anything, open Google Analytics and read those four data sharing boxes. If you're fine with them, you've saved yourself a migration. If you aren't, turn them off today, then begin [Matomo's 21-day trial](https://matomo.org/pricing/) and let both run side by side. Our [Matomo review](#matomo-review) covers what to expect once you're in.
