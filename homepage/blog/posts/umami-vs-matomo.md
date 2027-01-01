---
title: Umami vs Matomo: Which to Self-Host? (2027)
description: Umami or Matomo on your own server? Compare setup, server size, upkeep and paid plugins, with a five-question test to help you decide.
publish: 2027-03-08T18:04:00-05:00
---

Most people picking between these two should install Umami. It's quicker to set up and quicker to understand, and it gives you funnels, recordings and heatmaps without charging for them. Choose Matomo when you have a reason to: ecommerce reports, a tag manager, strict audit requirements, or a web host that only runs PHP.

This comparison is for people who've already decided to run analytics on their own server. We'll spend our time on what that's like, and keep the marketing claims out of it.

A word about us: PulseARR, our product, is an analytics tool you can't self-host, so it isn't a candidate here. We do compete with both of these in other ways. Prices and features were checked on January 1, 2027.

## Umami and Matomo at a glance

| | Umami | Matomo |
|---|---|---|
| Runs on | Node.js, usually in Docker | PHP and a web server |
| Database | PostgreSQL | MySQL or MariaDB |
| Works on ordinary shared hosting | No | Yes, for small sites |
| License | MIT | GPL version 3 |
| Cookies by default | No | Yes, and you can turn them off |
| Funnels | Included | $239 a year |
| Heatmaps and recordings | Included | $269 a year |
| Ecommerce reports | Revenue events | Included, in depth |
| Tag manager | No | Included |
| Email reports when self-hosted | No | Yes |
| Update | Two Docker commands | One button, or by hand |

## Installing them

**Umami** comes as a Docker Compose file with the app and the database in it. If you've used Docker before, you can have it running in a few minutes. You then add HTTPS with a web server in front, change the default password, and add your site. Without Docker, you'll install Node.js and PostgreSQL yourself, which takes longer.

**Matomo** works the way WordPress does. You upload a folder, create an empty database, open the address in a browser and follow a wizard. That makes it the only one of the two that fits on a cheap shared host, the kind where you don't have full control of the machine. Matomo says shared hosting is fine up to about 100,000 page views a month. If your site already runs WordPress, there's also a plugin that puts Matomo inside it.

So the "easy" choice depends on your background. People who live in a terminal find Umami simpler. People who've only ever used a hosting control panel will feel at home with Matomo.

## How big a server do you need?

Matomo [publishes its recommendations](https://matomo.org/faq/on-premise/matomo-requirements/), which is helpful. Umami doesn't give a memory figure in its install guide.

| Page views a month | What Matomo suggests |
|---|---|
| Up to 100,000 | 2 processor cores, 2 GB memory, 50 GB disk |
| Up to 1 million | 4 cores, 8 GB memory, 250 GB disk |
| More than 1 million | At least two servers, one of them for the database |

Let's put prices on the first two rows. At [DigitalOcean's listed prices](https://www.digitalocean.com/pricing/droplets), a 2-core, 2 GB machine is $18 a month and a 4-core, 8 GB one is $48. That second machine has 160 GB of disk, so for the full 250 GB you'd add storage.

One reason Matomo needs more is that it prepares its reports in advance. Past a few hundred visits a day, its docs recommend a scheduled job that builds reports every hour. Forget to set it up, and the reports get slower as you grow.

## Living with them

Here's what a typical year might bring.

| Job | Umami | Matomo |
|---|---|---|
| Updates | Pull the new image and restart | Click update, or replace the files |
| Database | Back up PostgreSQL | Back up MySQL, plus the config file |
| Scheduled jobs | None for basic use | Hourly report building |
| Plugins | None to manage | Each has its own version and license |
| PHP upgrades | Not relevant | Needed from time to time |

Matomo 6, for instance, needs PHP 8.1 and MySQL 8.0 or newer. If your host is behind, you have to sort that out before you can update. None of it is hard. There are more things that can go stale while you're busy.

Our rule of thumb is that whoever installs the tool will look after it. If that person leaves, could the next one manage? With Umami there's one file to explain. With Matomo there's more to hand over, and also a much larger pile of documentation to help them.

## The reports

![Umami's traffic overview](images/umami.webp)

Umami's menu covers traffic, events, sessions, funnels, journeys, retention, page speed and errors. You can learn the whole thing in an afternoon.

![The Matomo live demo](images/matomo.webp)

Matomo has dozens of reports in nested menus. It tracks searches on your site, downloads, outgoing links, ecommerce orders, abandoned carts and much more. You can build custom dashboards and save segments, which are groups such as "visitors from Spain who came twice."

You'll probably use a tenth of it. The trouble is that each person in a large organization uses a different tenth, and that's why Matomo suits them.

## What's free and what isn't

Umami keeps very little back from self-hosters. The cloud-only list is short: email reports, a streaming API, and connections to Search Console, Google Ads and payment tools.

Matomo's free core is large, and several popular features are [paid plugins](https://plugins.matomo.org/premium), priced per year. Suppose you want to match what Umami includes:

| You want | Umami | Matomo plugin, per year |
|---|---|---|
| Funnels | Free | $239 |
| Heatmaps and recordings | Free | $269 |
| Visitor paths | Free | $99 |
| Cohorts | Free | $99 |
| **Total** | **$0** | **$706** |

It works the other way too. Matomo's core has detailed ecommerce reports, a tag manager and scheduled email reports, and Umami has no free version of those.

There's a middle step for Matomo users. The Team bundle is $330 a month, and it includes nine premium features plus email support for up to 4 users. For one or two plugins, buying them separately is much cheaper. We go through that in [Matomo's pricing](#matomo-pricing).

## Cookies and privacy

Umami doesn't use cookies. It recognizes a visitor for up to a month, using a scrambled code, and then starts again.

Matomo sets first-party cookies by default, so it can recognize people for longer. You can switch them off. [Matomo explains what you lose](https://matomo.org/faq/general/faq_156/): unique and returning visitor counts become less accurate, and conversions are credited to the visit where they happened.

Matomo also has a long list of privacy settings, such as hiding part of an IP address, deleting old logs on a schedule, and letting a visitor opt out. If a data protection officer will read your setup line by line, Matomo gives them more to work with. If you'd rather have few settings to get wrong, that favors Umami.

With both, the visitor data stays on your machine. That's the benefit you're doing all this for, and neither one is ahead. What the law asks of you depends on where you and your visitors are, so check with a lawyer.

## A five-question test

Give a point to whichever tool each answer names.

1. Have you used Docker? **Yes:** Umami. **No:** Matomo.
2. Do you sell products and want cart and order reports? **Yes:** Matomo. **No:** Umami.
3. Do you want heatmaps or funnels with no extra bill? **Yes:** Umami. **No:** no point.
4. Will people outside your team ask for special reports? **Yes:** Matomo. **No:** Umami.
5. Is anyone going to spend an hour a month on upkeep? **Yes:** no point. **Not really:** Umami.

Three or more points for one tool is your answer. If it's close, take Umami first, because you'll find out sooner if it's wrong for you. Matomo lists an import for Google Analytics data, and Umami lists an import from Matomo, so changing your mind in that direction is possible as well.

## FAQs

### Can I run both on one server?

Yes, if it has the memory. They use different databases, so they won't get in each other's way. Running both for two weeks is a good way to choose.

### Will they report the same number of visitors?

No. Matomo's cookie can recognize someone for months, and Umami's code resets monthly. Compare pageviews instead. If those differ by more than about 10%, look for a page where one script is missing.

### Is Matomo or Umami better for WordPress?

Matomo has a free WordPress plugin that runs inside your existing site, so you need no second server. That's convenient for a small site. On a busy one, keep analytics on a separate machine so it doesn't slow your pages.

### Which one is better for a SaaS company?

Umami, for most, because funnels and retention are included. Neither works out recurring revenue by channel. If you don't have to self-host, look at the [Umami alternatives](#umami-alternatives), which cover that case.

## Before you install anything

Open both public demos in two tabs: [Umami's own stats](https://eu.umami.is/share/LGazGOecbDtaIwDr/umami.is) and [the Matomo demo](https://demo.matomo.cloud/). Try to find the top landing page for visitors from Google in each. Time yourself. Then decide who will do the updates, write their name down, and only after that start the server. If neither demo appeals, there are six more [self-hosted analytics tools](#best-self-hosted-analytics-tools) to look through.
