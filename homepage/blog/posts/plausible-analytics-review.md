---
title: Plausible Review (2027): Is It Enough for SaaS?
description: Plausible is a lovely traffic counter with no cookies. This review covers what it does well, and why a subscription business may outgrow its revenue report.
publish: 2027-01-25T14:54:00-05:00
---

Plausible is one of the easiest analytics tools to like. The whole report fits on one page, it needs no cookies, and you can learn it over a cup of coffee. If your question is "how many people came, and from where?", you could stop reading here and start the trial.

For a software business, there's usually a second question: "which of those people became customers, and are they still paying?" Plausible can answer a small part of that and, by design, no more. This review spends most of its time on that gap.

We should say who's writing. PulseARR is ours, and it focuses on exactly the part where Plausible stops. That gives us a reason to point at the gap, so we've linked Plausible's own documentation wherever we do. The review is based on its website, docs and public dashboard, with prices and features checked on January 1, 2027. We don't run Plausible on our own site.

## What is Plausible?

Plausible is a web analytics tool made by a small team in the EU. It's funded by its subscribers, its code is open source, and visitor data stays on European servers. People mostly choose it as a lighter, more private replacement for Google Analytics.

## A tour of the dashboard

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Plausible publishes [its own live stats](https://plausible.io/plausible.io), so you can poke around the real thing without signing up. Six numbers run along the top, including visitors, views per visit and bounce rate. A chart sits under them. Then come four panels: sources, pages, locations and devices.

Anything you press becomes a filter. Choose ChatGPT in the sources panel, and the pages panel shows what those visitors read. Most of the time, that's all the "analysis" a small site needs.

There's a detail in there that teaches you something, too. When we looked, over 95% of Plausible's own visitors were listed as "Direct / None", because lots of them are customers opening their dashboards. If you put any analytics tool on your app as well as your marketing site, you'll see the same thing. It's a good reason to count the two separately.

## What Plausible does well

**You can read it without training.** That sounds small until you've tried to show Google Analytics to a colleague. A tool that gets opened every week beats a powerful one that doesn't.

**It asks nothing of your visitors.** There are no cookies and nothing is stored in the browser. [Its data policy](https://plausible.io/data-policy) explains how it counts people with a code that's thrown away each day.

**It keeps your history.** Stats stay for as long as you're subscribed, with no time limit.

**It has grown without getting crowded.** Funnels, user journeys, Search Console data and AI traffic have all been added, and they stay out of the way until you want them.

**You're treated fairly when traffic jumps.** One month over your limit costs nothing extra.

**Every plan can connect to an AI assistant.** The MCP connection is included from Starter up, so you can ask about your stats in plain words.

## Where a SaaS business will feel the limits

### It forgets people overnight

A visitor today and the same visitor tomorrow are two people to Plausible. For a news article, who cares? For software, it matters a lot, since few people sign up for a $79 plan the first time they hear about it.

It reaches further than you might guess. Plausible's [funnels](https://plausible.io/docs/funnel-analysis) only count people who finish every step on the same day. So "visited pricing, came back tomorrow, signed up" looks like someone who gave up.

### Revenue lands on the last visit

On the Business plan you can send the amount of each sale. Plausible credits it to the visit where the payment happened. If someone found you through a podcast, tried the product for 14 days and then paid from inside your app, the podcast gets no money next to its name.

Plausible [says this itself](https://plausible.io/docs/ecommerce-revenue-tracking) and suggests a good workaround: measure which channels start trials, and use your billing tool for the rest.

### It doesn't know your subscriptions

There's no MRR, churn or lifetime value, because renewals, upgrades and cancellations happen in Stripe and Plausible isn't connected to it. Here's a made-up example of what that hides:

| | Trials started | Became customers | Still paying after 3 months | MRR after 3 months at $40 |
|---|---|---|---|---|
| Newsletter | 20 | 8 | 7 | $280 |
| Social posts | 60 | 9 | 2 | $80 |

By trials, which is what Plausible can show you, social posts win three to one. After three months, the newsletter is worth more than three times as much. You'd have to join Plausible and Stripe by hand to find that out.

## Is Plausible enough for your SaaS?

Try this quick check. Plausible is probably enough if you can say yes to most of these:

- You have fewer than about 20 customers, so you still know where each one came from.
- Nearly all of your marketing is content, and you judge it by visits and trials.
- You avoid cookies on principle, or because your customers expect it.
- Someone already keeps an eye on MRR and churn in your billing tool.

You'll want more if you're deciding between channels that cost money, or if customers from one channel seem to leave faster than others. At that point a count of trials can send you the wrong way.

Two common ways to fill the gap are to add a second tool or to switch. Plenty of teams keep Plausible for everyday traffic and add something that reads Stripe. PulseARR is one of those, and [our comparison](#pulsearr-vs-plausible) covers what you'd gain and lose. DataFast is another, and it works with more payment tools. If you'd rather see how the joined-up numbers are worked out first, start with [what revenue attribution is](#what-is-revenue-attribution).

## What Plausible costs

| Monthly pageviews | Starter | Growth | Business |
|---|---|---|---|
| 10,000 | $9 | $14 | $19 |
| 100,000 | $19 | $29 | $39 |
| 1 million | $69 | $104 | $139 |

Starter is for one site and one person. Funnels, journeys and revenue need Business. You get 30 days free, without a card, and the trial includes everything in Business. See [Plausible's price list](https://plausible.io/#pricing), or our longer look at [Plausible pricing](#plausible-pricing).

## Our verdict

As a traffic counter, Plausible is excellent, and we'd happily point a friend to it. The choices that limit it for SaaS are the same ones that make it private and calm. So we wouldn't call them flaws. They're a reason to be clear about what you're hiring it for.

**Choose it for:** blogs, content sites, public organizations, agencies with a few clients, and early software products.

**Think twice if:** you spend real money on marketing and need to know which channel brings customers who stay.

## FAQs

### Is Plausible really free of cookies?

Yes. Its script sets no cookies and writes nothing to the browser's storage. Plausible says you don't need a cookie banner for it. Other tools on your site might still need one.

### How accurate is Plausible?

It counts visits that cookie-based tools can miss when people decline a banner. On the other side, someone who returns on another day is counted again, so monthly visitor totals will look higher than the number of actual people.

### Can I see what one visitor did?

Not as an individual. User journeys on the Business plan show the paths that groups of visitors take, which is useful for finding popular routes to a sign-up.

### Is Plausible better than Google Analytics?

It's much easier, and it collects far less. Google Analytics goes deeper, works with Google Ads and costs nothing. We've put them next to each other in [Plausible vs Google Analytics](#plausible-vs-google-analytics).

### Can I host Plausible myself?

Yes, with the free Community Edition. It doesn't include funnels, journeys or revenue goals, and you look after the server.

## One thing to try this week

If you already use Plausible, add a "Trial started" goal and sort your sources by it. It takes a few minutes and tells you more than the visitor column ever will.

Then look at the customers from your best source and check in Stripe how many are still with you. If you'd like to see that step done for you, the [PulseARR demo](https://app.pulsearr.com/demo) has a Channels page with both halves on it.
