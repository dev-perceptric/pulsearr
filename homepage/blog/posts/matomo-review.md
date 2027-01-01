---
title: Matomo Review (2027): Is It Worth the Work?
description: Our Matomo review covers the reports, privacy settings, cloud and self-hosted costs, and who should think twice before taking on the upkeep.
publish: 2027-03-07T17:26:00-05:00
---

Matomo is the most complete analytics tool you can run on your own server, and it asks for more of your attention than most. If your organization cares where visitor data lives and has somebody technical, it's a very good choice. If you're a small team that checks traffic on Mondays, you'll be paying, in money or in time, for a great deal you never open.

This review draws on Matomo's website, its help pages and its public demo, all checked on January 1, 2027. We haven't run Matomo on our own site. And we make PulseARR, which also does website analytics, so please judge our complaints by whether you can confirm them.

## The quick facts

| | |
|---|---|
| Started | 2007, under the name Piwik |
| License | GPL version 3, with some paid plugins |
| Cloud price | From $26 a month for 50,000 hits, before tax |
| Self-hosted price | Free core, plus your server and any plugins |
| Trial | 21 days, no card |
| Cloud data kept in | Germany |
| Good at | Depth, control, ecommerce |
| Less good at | Simplicity, subscription revenue |

## What it's like to use

![The Matomo live demo](images/matomo.webp)

Open [the demo](https://demo.matomo.cloud/) and your first thought will probably be that there's a lot here. The menu on the left has sections for visitors, behavior, acquisition, ecommerce and goals, each with its own list of reports. You can build your own dashboard from any of them, which helps, and it's the first thing we'd suggest doing.

People who knew the older Google Analytics often feel comfortable quickly. The idea is the same: a report for each question, a date picker at the top, and segments to narrow things down. Somebody new to analytics will need a few hours and a bit of patience.

Three parts stand out.

**The visitor log.** You can read single visits from start to finish, with each page, search and download. When a number looks odd, this is where you find out why.

**No sampling.** Sampling means working out a report from part of the data. Matomo counts everything, so a report on last Tuesday is about all of last Tuesday.

**Ecommerce in the core.** Orders, products and abandoned carts are part of the free version. Open source competitors seldom go that far.

![One visitor's history in Matomo, as shown on its website](images/matomo-visitors.webp)

Matomo has kept up with AI as well. There's an AI Assistants report for people who arrive from tools like ChatGPT, and separate ones for the bots that read your pages.

## Cloud or self-hosted?

Both run the same software. The split is about who does the work and which extras you get.

| | Cloud | Self-hosted |
|---|---|---|
| Setup | Add a script | Server, database, installer, then the script |
| Updates | Done for you | One button, or replace the files |
| Funnels, A/B tests, heatmaps | Included | Paid plugins |
| Heatmaps and recordings a month | 1,500 pageviews and 150 recordings | No such limit |
| Raw data | Kept 24 months | As long as you like |
| Hits | You pay by volume | No limit from Matomo |
| People | 30 | No limit in the core, and plugins are priced by team size |

### What upkeep means in practice

Matomo needs PHP and MySQL or MariaDB. Version 6 wants [PHP 8.1 and MySQL 8.0 or newer](https://matomo.org/faq/on-premise/matomo-requirements/), so an older server may need work first.

Once you have more than a few hundred visits a day, you should also set up a job that prepares reports every hour. Without it, Matomo builds each report when you open it, and big ones can be slow.

Updating is one click most of the time. Matomo's advice, and ours, is to copy the database beforehand. Count on an hour a month over the year, with most months taking ten minutes and one taking an afternoon.

### What it costs

For 100,000 hits a month, the cloud is $42. To host the same site, the recommended server is about $18 a month. Funnels add $239 a year, and heatmaps with recordings add $269. If you put a price on your time, hosting comes out more expensive at that size, and cheaper once you reach a million. We've done the sums in [our guide to Matomo's pricing](#matomo-pricing).

One line to read twice: those plugin prices are for up to 4 people. At 5 to 20 people, [funnels alone are $1,859 a year](https://plugins.matomo.org/Funnels).

## Privacy, with the switches explained

Privacy is the reason many people look at Matomo, and the praise is deserved. It also depends on how you set it up.

Out of the box, Matomo uses first-party cookies. You can turn them off, hide part of each IP address, respect opt-outs and delete old logs on a timer. France's data protection authority is one of the bodies that has published an exemption for certain analytics, and Matomo has a guide to the settings it expects.

Two cautions come from Matomo's own help pages, which we found refreshingly direct.

- [Without cookies](https://matomo.org/faq/general/faq_156/), unique visitor counts get less accurate, and cohort and multi-channel reports show nothing.
- Turning off cookies [doesn't settle the consent question everywhere](https://matomo.org/faq/how-do-i-use-matomo-analytics-without-consent-or-cookie-banner/). It names Germany as a place where it recommends treating script-based tracking as something that needs consent.

So treat "privacy-friendly" as a set of tools that you still have to use. Your lawyer can tell you which settings fit your countries.

## What about revenue?

Shops are well served. Each order carries its products and total, and you can see the channel it came from. If you turn on attribution, you can compare several ways of sharing the credit, such as last click or an equal split.

Subscriptions are harder. An order is a single event, so a customer who pays $40 a month for two years looks like one $40 sale unless a developer sends each renewal. Matomo doesn't list a connection that turns Stripe subscriptions into monthly recurring revenue. You can see the differences in our [PulseARR and Matomo comparison](#pulsearr-vs-matomo).

## The good and the bad

**We like**

- You can own all of it: the code, the database and the history.
- The cloud plan holds nothing back. A $26 customer gets the same features as a $975 one.
- You can move between the cloud and your own server if your needs change.
- The help pages explain limits as well as features.

**We'd warn you about**

- The number of menus. Many teams will use five reports out of dozens.
- Plugin prices that jump when a fifth person joins.
- A heavier script. Plausible, a competitor, [puts it at 22 KB](https://plausible.io/vs-matomo), against 2.5 KB for its own.
- The upkeep, if nobody has been given the job.

## Who will be happy with it?

**A public body, hospital, university or bank** will find the control it needs, and probably has the staff to run it. Choose self-hosted.

**A shop or publisher with a marketing team** gets funnels, tests and heatmaps in one place. Choose the cloud.

**A freelancer or a tiny company** will be happier with something lighter. Try [Umami](#umami-analytics-review) if you'd like to host it, or Plausible if you wouldn't.

**A SaaS company** should ask what it wants to learn. If it's "where do people leave the sign-up form?", Matomo can help. If it's "which channel's customers are still paying in a year?", it can't.

## FAQs

### Is Matomo better than Google Analytics?

It's better at control and at showing you every visit. Google Analytics is better for advertising on Google, and it's free with no server. For most organizations it comes down to who should hold the data, which we look at in [Matomo vs Google Analytics](#matomo-vs-google-analytics).

### Is Matomo hard to install?

If you've installed WordPress by hand, it will feel familiar: upload the files, make a database, follow the steps. The ongoing care is the bigger commitment.

### Does Matomo slow down a website?

The script loads in the background, so visitors rarely feel it. What can slow things down is running Matomo on the same small server as your site. Give it its own machine when traffic grows.

### Can Matomo import my Google Analytics history?

Yes. There's an importer for both the cloud and self-hosted versions, and it has some limits on which details come across. Read its [import guide](https://matomo.org/google-analytics-importer/) before you close the old account.

## Our advice

Take the 21-day cloud trial, even if you plan to host it. In the first week, set up one goal and one dashboard with no more than six boxes. In the third week, check who has opened it. If it was only you, the smaller tools in our [Matomo alternatives](#matomo-alternatives) will serve you just as well, for less work.
