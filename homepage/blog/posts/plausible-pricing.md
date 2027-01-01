---
title: Plausible Pricing Explained (2027)
description: Plausible costs $9 to $139 a month up to 1M pageviews. See Starter, Growth and Business side by side, and work out which one your site needs.
publish: 2027-01-25T20:04:00-05:00
---

What will Plausible cost you? For a small personal site, $9 a month. For a growing business with 100,000 pageviews, somewhere from $19 to $39. At a million pageviews, $69 to $139.

Those ranges come from Plausible's three plans, which all offer the same traffic sizes. The plan decides your features and how many people can log in. The size follows your pageviews. Once you see it as two separate choices, the price list gets a lot easier to read.

We make PulseARR, another analytics tool with its own price list, and we show it once below where the comparison is useful. The Plausible numbers come from [its pricing page](https://plausible.io/#pricing) and [its guide to plans](https://plausible.io/docs/subscription-plans), checked on January 1, 2027.

## Plausible's prices at every size

| Monthly pageviews | Starter | Growth | Business |
|---|---|---|---|
| 10,000 | $9 | $14 | $19 |
| 100,000 | $19 | $29 | $39 |
| 200,000 | $29 | $44 | $59 |
| 500,000 | $49 | $74 | $99 |
| 1 million | $69 | $104 | $139 |

The sizes carry on up to 10 million, and anything bigger is a custom quote. If you pay for a year, you save two months, so a $19 plan comes to $190.

There's a pattern worth knowing: at every size, Growth costs about one and a half times Starter, and Business costs about double. So moving up a plan matters more as your traffic grows. At 10,000 pageviews, going from Starter to Business adds $10 a month. At a million, it adds $70.

## What you get on each plan

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

**Starter** is for one website and one person. You get the full one-page dashboard, goals, custom events, a Google Analytics import and an MCP connection, so you can ask an AI assistant about your stats.

**Growth** covers up to 3 sites and 3 people. It adds shared links and embedded dashboards, which is what you'd want for showing numbers to a client or a co-worker.

**Business** covers up to 10 sites and 10 people. It adds the features that answer business questions: funnels, user journeys, revenue tracking, custom properties and the Stats API.

**Enterprise** is the name for anything custom, such as single sign-on. You may end up with that label sooner than you'd expect, because Plausible uses it for every plan with a raised limit, even if all you added was more websites.

Here's the line that decides it for most people:

- Just you and one site? Starter.
- Someone else needs to see the numbers? Growth.
- You need to know what visitors bought, or where they gave up? Business.

## Three sites, three bills

Let's put real shapes on those sizes. These three are invented.

### A hobby food blog with 8,000 pageviews

One writer, one site, no shop. Starter at the 10,000 size is **$9 a month**, or $90 for a year. Nothing in the bigger plans would change what this blogger does on a Monday morning.

### A software company with 85,000 pageviews

Three people look after one marketing site. They want to see which pages lead to a trial, and what each campaign earns. Funnels and revenue are Business features, so that's the 100,000 size on Business: **$39 a month**.

If that company sells subscriptions through Stripe, our own tool is in the running too. PulseARR is $19 a month at 100,000 events, reads Stripe directly and shows new MRR by channel. It doesn't have funnels, and it uses cookies, so it isn't a straight swap. [PulseARR vs Plausible](#pulsearr-vs-plausible) lays out who should pick which.

### A news site with 900,000 pageviews

Six editors, two sites. Growth stops at 3 people, so six logins means Business at the 1 million size, which is **$139 a month**. There's a way to pay less, though. If only three of them change anything and the other three just read the numbers, those three can use a shared link, which doesn't count as a team member. That drops the site to Growth at **$104**.

Over a year of monthly payments, that one choice saves $420.

## Paying for more websites or people

This is where Plausible is kinder than its pricing table suggests. You don't need to jump to an unknown enterprise price.

- **More websites:** up to 500 sites costs an extra $50 a month on Business.
- **More people:** each person past the tenth is $15 a month.
- **More API calls:** each extra 1,000 an hour is $100 a month.

So picture a small web studio with 25 client sites, 12 staff and 200,000 pageviews in total. That's $59 for Business, plus $50 for the sites, plus $30 for two extra people: **$139 a month**. You ask Plausible by email, and they set it up for you to accept.

If you're in that position, it's worth comparing with tools that include more sites from the start. We did that in our list of [analytics tools for agencies](#analytics-for-agencies).

## What counts toward your limit?

Pageviews count, and so do custom events. File downloads, outbound link clicks, form submissions and 404 errors are all custom events, so turning on every option can push your total up faster than you'd think.

Here's how that adds up for a made-up site with 92,000 pageviews. Say it also records 5,000 outbound clicks, 2,500 downloads and 1,500 form submissions. That's 9,000 events, for a total of 101,000. The site just crossed into the next size because of extras. If nobody reads the outbound click report, switching it off is the easiest saving you'll find.

Goals based on visiting a page don't add anything, since that visit was counted already. So when you can, make your goal "reached /thank-you" instead of a custom event.

## What if you go over?

One busy month costs you nothing. Plausible asks you to move up only after two months in a row over your size, and then you have about a week before your dashboard locks. Your stats keep recording the whole time, and the dashboard opens again if your traffic settles back down.

That's generous, and it's helpful if your traffic jumps around with the seasons or the news.

## Can you get Plausible for free?

There's no free cloud plan. You can try every Business feature for 30 days without a card, so use that time to find out which ones you'd miss.

Developers have another route. The [Community Edition](https://plausible.io/self-hosted-web-analytics) is free to run on your own server. It leaves out funnels, user journeys and revenue goals, and new features arrive about twice a year. You'd also be the one making backups and applying security fixes. If you count even one hour a month of your own time, the $9 plan is usually the cheaper choice.

Nonprofits, schools and open source projects can ask for 15% off a yearly Business plan.

## FAQs

### How much is Plausible for 100,000 pageviews?

$19 a month on Starter, $29 on Growth and $39 on Business. Paying yearly brings those to $190, $290 and $390 for the year.

### Is there a cheaper alternative to Plausible?

A few. Umami's free plan covers 100,000 events on one website. Pirsch starts at $6 a month and includes 50 websites. Fathom's $15 plan covers 100,000 pageviews and 50 websites. Our list of [Plausible alternatives](#plausible-alternatives) compares them by what you need.

### Does every Plausible plan include revenue tracking?

No, you'll need Business. You also send the sale amount to Plausible yourself, usually from your thank-you page.

### Can I switch plans later?

Yes, up or down, and Plausible adjusts the charge for the days you've already paid for. There's no long contract.

### Is the Starter plan missing any basic reports?

No. Visitors, sources, pages, countries, devices and goals are all there. What's missing is sharing, extra sites and the deeper reports.

## Before you pick a plan

Start the 30-day trial on a day when your traffic is ordinary, and near the end of it, open the page where you choose a plan. Plausible will show how many pageviews you'd be billed for and mark a plan it thinks fits.

If the plan it suggests is Business and the reason is revenue, pause for a minute and read our [Plausible review](#plausible-analytics-review) first. It explains what that report can and can't tell you about subscriptions. You can also compare with [PulseARR's prices](https://pulsearr.com/pricing/), which sit on one page with a slider of their own.
