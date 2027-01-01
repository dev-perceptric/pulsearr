---
title: Matomo Pricing: Cloud vs Self-Hosted Costs (2027)
description: Matomo is free to self-host or from $26 a month in the cloud. See what hosting, plugins and your own time add, with the yearly totals worked out.
publish: 2027-02-28T11:06:00-05:00
---

Matomo costs nothing if you host it yourself and use the core features. Its cloud version starts at $26 a month for 50,000 hits, before tax. Between those two sits the part that catches people out: a self-hosted copy with a server, a couple of paid plugins and an hour of someone's time each month can cost more than twice what the cloud does.

So let's add all of it up. You'll find the full price list, the cost of going over your limit, and two yearly totals you can adjust with your own numbers.

These figures come from Matomo's website and were checked on January 1, 2027. You should also know that we make PulseARR, which is a different kind of analytics tool with its own pricing page to defend.

## Matomo Cloud prices

Every cloud plan has the same features. You pay for hits.

A [hit](https://matomo.org/faq/general/what-is-a-hit/) is one thing that gets recorded. A page view is a hit, and so is an event, a download, a click on an outside link or a search on your site. Some visits from AI systems count as well.

| Hits a month | Monthly | Yearly (two months free) |
|---|---|---|
| 50,000 | $26 | $260 |
| 100,000 | $42 | $420 |
| 300,000 | $85 | $850 |
| 600,000 | $139 | $1,390 |
| 1 million | $204 | $2,040 |
| 2 million | $399 | $3,990 |
| 5 million | $975 | $9,750 |

Above 10 million hits, you'll need a quote. Tax is added on top of all of these.

Each plan covers 30 websites and 30 people. It includes funnels, cohorts, A/B tests, custom reports and attribution, which are paid extras when you host Matomo yourself. Heatmaps are included up to 1,500 pageviews a month, and recordings up to 150. Raw data is kept for 24 months, and finished reports stay for good.

![Matomo's visitor reports, as shown on its website](images/matomo-visitors.webp)

There's a 21-day trial, and you won't need a card.

### How many hits will you have?

Start with your monthly page views and add the other things you track. For a typical content site:

- 40,000 page views
- 6,000 clicks to other websites
- 2,000 searches and downloads
- 7,000 events, such as "pressed play"

That's 55,000 hits from a site whose owner would have said "about 40,000 views." A safe guess is your page views plus a third. If you have a product where people click all day, count the events properly, because they can easily outnumber the pages.

### What happens when you go over?

On the 50,000 plan, each extra 5,000 hits costs $2.60. So when does it make sense to move up?

| Hits used | 50,000 plan plus extras | 100,000 plan |
|---|---|---|
| 60,000 | $31.20 | $42 |
| 70,000 | $36.40 | $42 |
| 80,000 | $41.60 | $42 |
| 85,000 | $44.20 | $42 |

If you regularly pass 80,000, upgrade. If you go over once after a good month, leave the plan alone.

## Matomo On-Premise prices

On-Premise is Matomo's name for the version you install on your own server. The core is free, with no limit on hits, websites or people. You get traffic reports, goals, ecommerce, a tag manager, a visitor log and scheduled emails.

Then come the extras, in two forms.

### Single plugins

[Premium plugins](https://plugins.matomo.org/premium) are paid by the year. These prices are for up to 4 people who use your Matomo.

| Plugin | Per year |
|---|---|
| Funnels | $239 |
| Heatmaps and recordings | $269 |
| Custom reports | $269 |
| A/B testing | $269 |
| Search keywords | $189 |
| Form analytics | $179 |
| Cohorts | $99 |
| Multi-channel attribution | $99 |
| Users flow | $99 |
| Activity log | $39 |

Each one covers unlimited websites and has a 30-day trial.

**Watch the fifth person.** The next size up is 20 people, and the jump is steep. [Funnels](https://plugins.matomo.org/Funnels) goes from $239 to $1,859 a year, and heatmaps with recordings go from $269 to $2,089. So before you give everyone in the company a login, ask who could live with an emailed report. Those are in the free core.

### Bundles

| Bundle | Monthly | Paid yearly | Limits |
|---|---|---|---|
| Team | $330 | $3,300 | 4 people, 5 million hits a month |
| Business | $1,740 | $17,400 | 20 people, 30 million hits a month |
| Enterprise | $4,080 | $40,800 | 50 people, 100 million hits a month |

Here's something you won't see pointed out on the pricing page. The Team bundle has nine premium features. Bought one at a time, they cost $1,731 a year: $269 for custom reports, $239 for funnels, $99 for users flow, $219 for media, $269 for heatmaps and recordings, $179 for forms, $189 for search keywords, $169 for WooCommerce and $99 for page speed.

That's $1,569 less than the bundle. What the extra money gets you is email support on weekdays, with a reply within 12 hours. If Matomo being down would stop your team, that may be worth it. If you only want the features, buy the plugins.

## What a server costs

Matomo [recommends](https://matomo.org/faq/on-premise/matomo-requirements/) 2 processor cores, 2 GB of memory and a 50 GB disk for up to 100,000 page views a month. For a million, it's 4 cores, 8 GB and 250 GB.

At [DigitalOcean's list prices](https://www.digitalocean.com/pricing/droplets), those two machines are $18 and $48 a month. Other hosts charge more or less. The $48 machine comes with 160 GB of disk, so you'd add some to match the advice.

A small site can skip this. Matomo runs on ordinary shared hosting up to around 100,000 page views, so if you already pay for a web host, your server cost may be zero.

## Two yearly totals

Now for the sum most comparisons leave out. We've assumed one hour a month for updates, backups and the odd problem, at $50 an hour. That hour is our estimate, so use your own.

**A site with 100,000 hits a month, with funnels and heatmaps:**

| | Self-hosted | Cloud |
|---|---|---|
| Matomo plan | $0 | $504 |
| Server, at $18 a month | $216 | $0 |
| Funnels plugin | $239 | Included |
| Heatmaps and recordings plugin | $269 | Included, with limits |
| 12 hours of work | $600 | $0 |
| **Year one** | **$1,324** | **$504** |

**A site with 1 million hits a month, with the same plugins:**

| | Self-hosted | Cloud |
|---|---|---|
| Matomo plan | $0 | $2,448 |
| Server, at $48 a month | $576 | $0 |
| Two plugins | $508 | Included, with limits |
| 12 hours of work | $600 | $0 |
| **Year one** | **$1,684** | **$2,448** |

So the cloud wins for the smaller site and hosting wins for the larger one. The crossing point is somewhere around 600,000 hits. At 300,000, the cloud is $1,020 a year, which is still less than the self-hosted total. At 600,000 it's $1,668, and the two are about even.

Two things can change the answer. Without paid plugins, the small site costs $816 to host, and only $216 if you don't count your time. And if you need more than 150 recordings a month, hosting gives you no such limit.

## Ways to spend less

1. **Pay yearly.** It takes off two months, or 17%.
2. **Record fewer events.** If nobody reads the "scrolled to 25%" event, stop sending it. It's a hit each time.
3. **Ask about a nonprofit discount.** Matomo says one may be available.
4. **Begin on the cloud.** You can move to your own server later, and Matomo supports the switch in both directions.
5. **Try a plugin before paying.** Thirty days is long enough to see whether anyone opens the heatmaps.

## Is it worth it?

Matomo makes sense when you need control of your data and a lot of reports in one place. At $42 for 100,000 hits, it costs more than a simple tool and you get heatmaps, funnels and A/B tests for it, which many teams buy separately.

It's poor value if you look at four numbers a week. Plausible covers that for $19 a month at the same traffic, and Umami does it free. Our [Matomo alternatives](#matomo-alternatives) compare those side by side. And if the reports you want are about subscriptions, Matomo has no MRR by channel at any price. That's what we built [PulseARR](https://pulsearr.com/pricing/) for, at $19 a month for 100,000 events.

## FAQs

### Is Matomo really free?

The On-Premise core is, for as long as you like and for any number of sites. Matomo has said it will [always be possible to host it yourself](https://matomo.org/100-data-ownership/) without paying. You pay for the server, any premium plugins and your time.

### Does Matomo Cloud have a free plan?

No. It has a 21-day free trial. After that, the cheapest plan is $26 a month.

### Is the WordPress plugin free?

Yes, the basic plugin is free, and premium features cost extra there as well. It runs on your existing WordPress hosting, so keep an eye on speed if your site is busy.

### Can I change plans later?

Yes. Cloud plans are sized by hits, so you move up or down as your traffic changes. Check the [pricing page](https://matomo.org/pricing/) before you renew, because prices may have moved since we checked.

## Do this before you choose

Look up three numbers: last month's page views, last month's events, and how many recordings you'd want to watch. Put them into the two tables above. If the answer is close, take the cloud trial, since it costs nothing and shows you your true hit count. For the other side of the decision, our [Matomo review](#matomo-review) looks at what you get for the money.
