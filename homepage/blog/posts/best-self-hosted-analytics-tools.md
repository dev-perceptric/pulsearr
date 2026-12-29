---
title: 8 Best Self-Hosted Analytics Tools in 2027
description: Compare 8 self-hosted analytics tools by server needs, setup, upkeep and features, so you can run one you'll still be happy with a year from now.
publish: 2027-01-21T16:10:00-05:00
---

Running your own analytics means your visitor data stays on a machine you control, there's no monthly plan to outgrow, and you can keep your history for as long as you like. If you're reasonably comfortable with a server, it can be one of the more satisfying weekend projects around.

It's also a small, ongoing commitment. Somebody has to install updates, check that backups work, and notice when the disk fills up. Many guides skip that part. We'd rather tell you now, because a surprise like that is a common reason to give up.

Below are 8 tools you can host yourself. For each one we've noted what it needs to run, how you install it and what you'll miss compared with a paid cloud version.

PulseARR is our own product. It isn't on this list because we only offer it as a hosted service, and take our one mention of it with a grain of salt. Prices and features come from each company's own website, checked on December 29, 2026.

## What is self-hosted analytics?

With most analytics tools, a script on your website sends each visit to the company's servers, and you log in there to see your reports. With self-hosted analytics, that server is yours. You install the software, point the script at your own address, and open the reports there.

There are usually three pieces:

- **The app,** which receives the visits and shows you the dashboard.
- **The database,** which stores everything.
- **The script,** which sits on your website and reports each page view.

GoAccess, one of the tools below, skips the script. It reads the log your web server already keeps.

You'll also see the word Docker a lot. It's a free tool that packages an app with everything it needs, so you can start it with one or two commands. If you've never used it, a tool that offers Docker Compose is a friendly place to learn, because the app and its database start together.

## What does it really cost?

The software on this list is free. The rest of the bill has three parts.

**A server.** The amount of memory matters most. A tool that runs in 2 GB costs you less each month than one that needs 4 GB or more.

**Your time.** A good rule is to expect a few hours for setup, then a little time each month for updates and a look at the backups. If your time is worth $50 an hour, even one hour a month costs more than many hosted plans.

**Add-ons.** Some projects charge for extra features. Matomo is the main example here.

These are the needs each project gives in its own guide:

| Tool | Memory the guide asks for | Database | Install with |
|---|---|---|---|
| Matomo | 2 GB for up to 100,000 page views a month | MySQL or MariaDB | PHP on a web server |
| Umami | Not stated | PostgreSQL | Docker Compose or Node.js |
| Plausible | 2 GB or more | Includes ClickHouse | Docker Compose |
| GoAccess | Depends on the size of your logs | None | One small program |
| OpenPanel | 4 GB or more | PostgreSQL and ClickHouse | Its own setup tool, with Docker |
| Countly Lite | We couldn't open its server guide | MongoDB | Install script or Docker |
| Ackee | Not stated | MongoDB | Docker Compose or Node.js |
| Shynet | A small server, with no figure given | PostgreSQL or SQLite | Docker |

ClickHouse, which appears twice there, is a database made for counting very large numbers of events quickly. It's excellent at that, and it's also the reason some of these tools ask for more memory.

## 8 best self-hosted analytics tools in 2027

Every tool here is free to run yourself. The last column shows the hosted version, in case you change your mind.

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Matomo | Organizations that need full reports | Free core software | $26 a month in the cloud |
| Umami | An easy first install | Free, all on your server | $20 a month in the cloud |
| Plausible Community Edition | A simple report you can share | Free, all on your server | $9 a month in the cloud |
| GoAccess | Reading server logs, with no script | Free | No paid plan |
| OpenPanel | Product analytics on your own server | Free, no event limit | $2.50 a month in the cloud |
| Countly Lite | Mobile and desktop apps | Free | $175 a month in the cloud |
| Ackee | The bare minimum, done nicely | Free | No paid plan |
| Shynet | Developers who like Python | Free | No paid plan |

### 1. Matomo

**Best for:** Organizations that need full reports
**Pricing:** Free core software, with paid add-ons
**Website:** [matomo.org](https://matomo.org/)

![The Matomo live demo](images/matomo.webp)

Matomo is a comfortable choice for a school, a clinic or a public office, where the rules say the data stays in-house and the reports still have to be thorough. It runs on PHP and MySQL, which is what a lot of ordinary web hosting already offers. Matomo says small sites can even run it on a shared hosting account.

Its guide is generous with sizing advice too. Up to 100,000 page views a month, it suggests 2 processors, 2 GB of memory and a 50 GB disk. For a million, that becomes 4 processors, 8 GB and 250 GB.

Here are Matomo's main features when you host it:

- Traffic, goals and ecommerce reports (free core)
- Segments, for comparing groups of visitors (free core)
- A plugin that runs Matomo inside WordPress (free)
- Funnels (paid add-on, from $239 a year)
- Heatmaps and session recordings (paid add-on, from $269 a year)

A few things to weigh up:

- Add-ons can add up. Funnels and heatmaps together start at $508 a year, which is more than the smallest cloud plan costs, and that plan includes both.
- Above a million actions a month, Matomo recommends at least two servers.
- You'll want to turn on its report processing in the background once traffic grows.

Overall, Matomo is the one to pick when the reports have to satisfy more people than just you.

#### Matomo pricing

- **On-Premise:** free core, with [add-ons priced by the year](https://plugins.matomo.org/premium)
- **Cloud:** $26 a month before tax for 50,000 hits

See [Matomo's pricing](https://matomo.org/pricing/).

### 2. Umami

**Best for:** An easy first install
**Pricing:** Free to self-host
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

If this is your first time hosting anything, Umami is a gentle way in. There's one app and one PostgreSQL database, and the Docker Compose file starts both. You create one secret key, run one command, and the login page appears.

It asks you to replace the default password before you can carry on, which is a small detail that prevents a very common mistake.

Here are Umami's main features when you host it:

- Pages, sources, countries and devices, without cookies
- Funnels, journeys, goals and retention
- Custom events, such as a button click
- A read-only MCP server you can switch on, so an AI assistant can answer questions about your data

A few things to weigh up:

- Email reports and the streaming API are only in the cloud version.
- PostgreSQL is the database to plan for, since that's the one its docs support.
- To open it to the web safely, you'll put it behind a web server that handles HTTPS.

Updating is a matter of downloading the new image and restarting, and your data is kept until you decide to delete it.

Overall, we'd suggest Umami to most people who ask where to begin.

#### Umami pricing

- **Self-hosted:** free
- **Cloud:** free for 100,000 events a month on one website, then $20 a month for 1 million

See the [install guide](https://umami.is/docs/install) and [Umami's pricing](https://umami.is/pricing).

### 3. Plausible Community Edition

**Best for:** A simple report you can share
**Pricing:** Free to self-host
**Website:** [plausible.io](https://plausible.io/self-hosted-web-analytics)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Plausible's report fits on one page, and people who've never seen an analytics tool can read it. That's handy when you're hosting for a club, a client or a colleague and don't want to give lessons.

The self-hosted version is called Community Edition. You download a folder, fill in your web address and a secret key, and start it with Docker Compose. It can arrange its own HTTPS certificate, so there's one less thing to set up.

Here's what you get in the Community Edition:

- The one-page dashboard, without cookies
- Goals and custom events
- Export and import, including moving to or from Plausible's cloud
- Help from the community

A few things to weigh up:

- Funnels, user journeys and ecommerce revenue goals stay in the cloud version.
- It's released twice a year. Security fixes only protect you once you install them, so keep an eye on the releases page.
- Bot filtering is basic, and your visitor count may include a few robots.
- Your processor needs to support SSE 4.2 or NEON. Most recent ones do, though a very old spare machine may not.

Overall, it's a lovely tool for sharing simple numbers, as long as you don't need funnels.

#### Plausible pricing

- **Community Edition:** free
- **Cloud:** from $9 a month for up to 10,000 pageviews

See [how the two versions compare](https://plausible.io/self-hosted-web-analytics).

### 4. GoAccess

**Best for:** Reading server logs, with no script
**Pricing:** Free
**Website:** [goaccess.io](https://goaccess.io/)

![GoAccess in the terminal, as shown on its homepage](images/goaccess.webp)

GoAccess takes a different route from everything else here. Your web server already writes down every request it gets, in a file called an access log. GoAccess reads that file and turns it into charts, either in your terminal or as a web page that updates live.

Because nothing runs in the visitor's browser, ad blockers can't hide anyone. It'll also show you things scripts miss, such as broken links, downloads and bots poking at your login page.

Here are GoAccess's main features, all of them free:

- Live reports in the terminal or the browser
- Support for logs from Apache, Nginx, Caddy, Amazon S3, CloudFront and more
- Export to HTML, JSON or CSV
- A single small program, with almost nothing else to install

A few things to weigh up:

- Logs count requests, so you'll see lots of bots, and visitor numbers often look higher than in other tools.
- You can't track button clicks or other actions on the page.
- You need access to the logs. Some hosting services don't share them.
- Logs often contain IP addresses, so decide how long you'll keep them.

Overall, GoAccess is a brilliant free companion to one of the other tools, and it takes minutes to try.

#### GoAccess pricing

It's free under the MIT license. The [FAQ](https://goaccess.io/faq) explains memory use and log formats.

### 5. OpenPanel

**Best for:** Product analytics on your own server
**Pricing:** Free to self-host, with no event limit
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

If you've built an app and want to know what people do after they log in, OpenPanel gives you that without sending user data to anyone else. You'll find funnels, retention and a page for each user, along with the usual traffic report.

Its setup tool asks a few questions, writes the files and generates the passwords for you. There's a "doctor" command too, which checks your install and repairs what it can.

Here are OpenPanel's main features, all of them in the self-hosted version:

- Traffic reports without cookies
- Funnels, retention and user profiles
- Session replay and revenue tracking
- An AI chat, if you add your own OpenAI or Anthropic key

A few things to weigh up:

- Plan for at least 4 GB of memory, because several services run side by side.
- It's only been tested on Ubuntu 24.04, although it should work on other Linux systems that run Docker.
- It sends a small daily message to OpenPanel with your dashboard's address and event count. One setting turns that off.
- When we checked, the docs described version 3, which supporters get first. If you're on the public 2.x release, use the matching instructions.

Overall, OpenPanel suits a developer who'd like deep product reports and doesn't mind a slightly bigger server.

#### OpenPanel pricing

- **Self-hosted:** free
- **Cloud:** from $2.50 a month for 5,000 events

See the [self-hosting guide](https://openpanel.dev/docs/self-hosting/self-hosting) and [OpenPanel's pricing](https://openpanel.dev/pricing).

### 6. Countly Lite

**Best for:** Mobile and desktop apps
**Pricing:** Free to self-host
**Website:** [countly.com/lite](https://countly.com/lite)

![The Countly Lite page on Countly's website](images/countly-lite.webp)

Most tools on this list are made for websites. Countly Lite also measures iPhone, Android, Mac, Windows and Linux apps, and it does some jobs you'd often buy separately, such as crash reports and push notifications.

There's an install script for a fresh Ubuntu, CentOS or Red Hat server that sets up everything it needs. A Docker option is there as well.

Here are Countly Lite's main features, all of them free:

- Analytics for mobile, web and desktop apps
- User profiles, cohorts, funnels and retention
- Crash and error reports
- Push notifications and surveys
- More than 20 plugins

A few things to weigh up:

- The install script expects an empty server, so don't run it on the machine that hosts your website.
- The license has extra conditions, including keeping Countly's logo and name in place. Read it first if you're building something for clients.
- Some analysis tools, such as Drill and Journeys, are in the paid versions.
- Help comes from the community on this version.

Overall, Countly Lite is the natural pick if an app matters more to you than a website.

#### Countly pricing

- **Lite:** free, on your server
- **Flex:** from $175 a month, in a private cloud run by Countly
- **Enterprise:** custom price, on your own servers with support

See [Countly's pricing](https://countly.com/pricing).

### 7. Ackee

**Best for:** The bare minimum, done nicely
**Pricing:** Free
**Website:** [ackee.electerious.com](https://ackee.electerious.com/)

![Ackee's dashboard, as shown on its homepage](images/ackee.webp)

Ackee shows you views, referring sites, visit length and very little else. It looks good, it's quick to read, and one install can follow as many domains as you like.

It's also stricter about privacy than most. By default it doesn't record browser, device or screen details at all, because it treats them as personal. You can turn them on once a visitor agrees.

Here are Ackee's main features, all of them free:

- Views, referring sites and visit length
- Events, such as a newsletter sign-up
- Many websites in one place
- A GraphQL API, which lets developers build their own reports on top

A few things to weigh up:

- There's no hosted version, so it's your server or nothing.
- It needs recent versions of Node.js (24 or newer) and MongoDB (7 or newer) if you install it without Docker.
- You won't find funnels, retention or revenue.

The project is looked after, too. Its latest release came out ten days before we checked.

Overall, Ackee is a treat for people who find most dashboards too busy.

#### Ackee pricing

Ackee is free under the MIT license, and the maker accepts donations. The code is [on GitHub](https://github.com/electerious/Ackee).

### 8. Shynet

**Best for:** Developers who like Python
**Pricing:** Free
**Website:** [github.com/milesmcc/shynet](https://github.com/milesmcc/shynet)

![Shynet's dashboard, as shown in its GitHub README](images/shynet.webp)

Shynet is built with Django, a popular Python framework, so it'll feel familiar if that's your world. It runs as one Docker container on a small server, and it can keep its data in a single SQLite file, so there's no database server to manage.

It has a few clever habits. The script weighs less than a kilobyte, and if a visitor has JavaScript switched off, a tiny invisible image counts the visit instead. Shynet also leaves out visitors who've turned on Do Not Track in their browser, unless you decide otherwise.

Here are Shynet's main features, all of them free:

- Visits, page load time, bounce rate and visit length
- Referring sites, locations, browsers and devices
- No cookies
- Several users, each with their own websites

A few things to weigh up:

- Its own README says it takes a fair amount of technical know-how, and that it hasn't been tested on very busy sites.
- Two-factor login and detailed exports are still listed as planned.
- The latest release, from March 2026, covered security and dependency updates. New features seem to come slowly.

Overall, Shynet is a neat fit for a developer's personal projects.

#### Shynet pricing

Shynet is free under the Apache 2.0 license. Everything is on its [GitHub page](https://github.com/milesmcc/shynet).

## How to choose

Try matching the tool to the server and the time you have:

- **You've never hosted an app:** Umami.
- **You have ordinary PHP web hosting:** Matomo.
- **You want something anyone can read:** Plausible Community Edition.
- **You can't or won't add a script:** GoAccess.
- **You need to follow users inside a product:** OpenPanel, or Countly Lite for mobile apps.
- **You want less on the screen:** Ackee or Shynet.

It's also fine to decide that hosting isn't for you. If you mostly want open code you can inspect, our list of [open source web analytics tools](#best-open-source-web-analytics-tools) includes several with a cloud version. And if you're after subscription revenue by channel, our own PulseARR does that as a hosted service, next to whatever you run yourself.

## A calm way to get started

1. **Use a separate server or subdomain,** such as `stats.yoursite.com`. If something breaks, your website keeps going.
2. **Set up backups on the first day.** Then restore one, just to see that it works. It's a dull hour, and you'll be grateful for it later.
3. **Lock it down.** Change default passwords, use HTTPS, and close registration if the tool allows new sign-ups.
4. **Subscribe to new releases on GitHub.** You'll hear about security fixes without having to remember to look.
5. **Run it next to your current tool for two weeks.** The totals won't match exactly, and that's normal.

## FAQs

### Is self-hosted analytics better for privacy?

It can be, because no outside company receives your visitors' data. You also become the one responsible for protecting it. Rules such as GDPR, the European privacy law, still apply when the server is yours.

### Can I run analytics on the same server as my website?

You can for a small site, though a separate one is safer. A busy day for your website is also a busy day for your analytics, and you don't want them competing for memory.

### How much server do I need?

For a small site, 2 GB of memory is the figure Matomo and Plausible both give. OpenPanel asks for 4 GB. Start small, since most hosting companies let you move to a bigger server later.

### Will ad blockers still block a self-hosted tool?

Less often, because the script comes from your own address and it isn't on the well-known lists. Some blockers look at file names and patterns too, so a few visits may still go missing. GoAccess avoids the issue by reading server logs.

### What happens if I stop updating it?

It'll probably keep working for a while, and that's the trouble. Old software collects known security holes. If you notice you've skipped updates for months, moving to a hosted plan is a sensible decision and nothing to feel bad about.

## Where to go from here

Pick a quiet evening and install Umami, or whichever tool caught your eye, on your own computer first. Most of these run locally, so you can look around before you rent a server.

If it still feels fun an hour later, that's a good sign. And if it doesn't, you've learned something useful for the price of one evening.
