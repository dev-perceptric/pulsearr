---
title: 8 Best Open Source Web Analytics Tools in 2027
description: Compare 8 open source web analytics tools by license, features and price, and see what each one keeps for its paid version before you commit.
publish: 2027-01-09T09:48:00-05:00
---

With open source analytics, you can check exactly what a tool records about your visitors, keep using it if the company changes direction, and often pay nothing at all. That's a rare amount of control over something as personal as visitor data.

The tricky part is that "open source" can mean a few different things. Sometimes the free code is the whole product. Sometimes a few good features are saved for the paid version, and you only find out after you've set everything up. That can be a frustrating afternoon.

So for each of these 8 tools, we've noted the license, what the open version leaves out, and what the hosted version costs if you'd rather not run a server. You don't need to be a developer to follow along. If you do plan to install one yourself, our guide to [self-hosted analytics tools](#best-self-hosted-analytics-tools) goes further into servers and upkeep.

PulseARR is our own product. It isn't on this list because its code isn't open source, and take our one mention of it with a grain of salt. Prices and features come from each company's own website, checked on December 29, 2026.

## What does open source mean for analytics?

Open source software has code that anyone can read, use and change, under rules written in a license. For analytics, that gives you three practical things.

**You can verify the privacy claims.** A company can say it doesn't store IP addresses. With open code, you or someone you trust can look.

**You have a way out.** If prices rise or the company closes, you can run the code yourself and keep going.

**You can change it.** Most people never will, and that's fine. It still means other people can fix bugs and build add-ons that you benefit from.

One thing it doesn't promise is a zero bill. Free code still needs a computer to run on. That's why many of these projects also sell a hosted version, and those subscriptions often pay for the development.

### The licenses, in plain words

You'll see a handful of license names on this list. Here's the short version:

| License | What it allows, roughly | Tools here |
|---|---|---|
| MIT | Do nearly anything, as long as you keep the notice | Umami, most of PostHog |
| GPL | Use it freely. If you share a changed version, share its code too | Matomo |
| AGPL | Like GPL, and it also covers changed versions you run for others over the internet | Plausible, Rybbit, Swetrix, OpenPanel |
| EUPL | A European license that also asks you to share changes | GoatCounter, slightly modified |

If you only want to measure your own website, all of these are fine. The differences start to matter if you plan to build a product on top of one, and that's a good moment to ask a lawyer.

## How to tell if a project is healthy

A tool can be open source and also abandoned. Before you rely on one, spend five minutes on its GitHub page, which is where most of these projects keep their code:

- **Look at the latest release.** Something within the past year is reassuring, and the past few months is better.
- **Read the comparison between free and paid.** Good projects say clearly what's missing.
- **Check how updates work.** One command is ideal.
- **See who pays for it.** Subscriptions or steady donations are a good sign that someone will still be there next year.

Stars, GitHub's version of likes, show that many people are interested. They don't tell you whether anyone is fixing bugs this month.

## 8 best open source web analytics tools in 2027

"Paid cloud" means the company hosts it for you. Prices are billed monthly.

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Umami | Most people starting out | Self-host, or 100,000 events a month in the cloud | $20 for 1 million events |
| Matomo | Replacing Google Analytics in full | Self-host | $26 for 50,000 hits |
| Plausible | Simple reports from an established team | Self-host the Community Edition | $9 for 10,000 pageviews |
| Rybbit | A modern dashboard with session replay | Self-host | $19 for 100,000 pageviews |
| PostHog | Product teams with developers | 1 million events a month in the cloud | Pay for what you use |
| OpenPanel | Web and product analytics with nothing held back | Self-host | $2.50 for 5,000 events |
| Swetrix | Traffic, errors and speed in one place | Self-host the Community Edition | $19 for 100,000 events |
| GoatCounter | Personal sites and tiny servers | Hosted version is free for reasonable use | No paid plan |

### 1. Umami

**Best for:** Most people starting out
**Pricing:** Free to self-host, free cloud plan, paid from $20 a month
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

Umami is an easy first recommendation. The license is MIT, the friendliest of the bunch, and the project is busy: its latest release came out this month. More than 41,000 people have starred it on GitHub.

It also grows with you. You can begin with visitors and pages, then add funnels or goals later without switching tools.

Here are Umami's main features:

- Traffic reports without cookies (every version)
- Funnels, journeys, retention and goals (Hobby)
- Revenue and attribution reports (Hobby)
- Up to 20 websites and API access in the cloud (Pro)
- Session replays and heatmaps in the cloud (Business)

A couple of things to weigh up:

- Umami says email reports and its streaming API are only in the cloud version.
- The free cloud plan covers one website and keeps 6 months of data. When you host it yourself, data stays until you delete it.

Overall, start here if you're unsure. It's easy to try in the cloud first and move to your own server later.

#### Umami pricing

- **Self-hosted:** free
- **Hobby:** free for 100,000 events a month
- **Pro:** $20 a month
- **Business:** $200 a month

See [Umami's pricing](https://umami.is/pricing).

### 2. Matomo

**Best for:** Replacing Google Analytics in full
**Pricing:** Free to self-host, or from $26 a month in the cloud
**Website:** [matomo.org](https://matomo.org/)

![The Matomo live demo](images/matomo.webp)

Matomo covers more website ground than any other tool here. It has ecommerce reports, goals, segments and a tag manager, and it has add-ons for almost everything else. Matomo points to banking, insurance and government as good fits for hosting it yourself, because they need to know where their data lives.

The core is under the GPL license, and Matomo says the download will always be free.

Here are Matomo's main features:

- Traffic, goals and ecommerce reports (free download)
- Import from Google Analytics (Cloud)
- Funnels, cohorts and A/B testing (Cloud, while hosting it yourself can mean paid add-ons)
- Heatmaps and session recordings (Cloud, with monthly limits)
- A plugin for WordPress, so you can run it inside your site

A few things to weigh up:

- This is the tool where the gap between free and paid matters most. If funnels or heatmaps are the reason you want it, price the add-ons before you install.
- It uses cookies unless you turn them off.
- Expect a learning curve like the one in Google Analytics.

Overall, Matomo is the safest pick when a colleague will ask, "but can it do this?" The answer is usually yes.

#### Matomo pricing

- **On-Premise:** free core, with optional paid plugins
- **Cloud:** $26 a month before tax for 50,000 hits

See [Matomo's pricing](https://matomo.org/pricing/).

### 3. Plausible

**Best for:** Simple reports from an established team
**Pricing:** Free Community Edition, or from $9 a month in the cloud
**Website:** [plausible.io](https://plausible.io/)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Plausible shows your whole report on one page and doesn't use cookies. A team of 11 has run it since 2018 without outside investors, and cloud subscriptions pay for the work. If you worry about projects disappearing, that's a comforting history.

The open version is called Community Edition. Plausible is refreshingly direct about [how it differs from the cloud](https://plausible.io/self-hosted-web-analytics).

Here are Plausible's main features:

- One-page dashboard with goals and custom events (Community Edition, or Starter)
- CSV export and import, so you can move between versions (Community Edition, or Starter)
- Shared access for up to 3 team members (Growth)
- Funnels, user journeys and ecommerce revenue (Business)

A few things to weigh up:

- Funnels, user journeys, revenue goals and single sign-on aren't in the Community Edition.
- The Community Edition is released twice a year, so new features take a while to arrive.
- Its bot filtering is more basic, which can mean a few more fake visits in your numbers.

Overall, Plausible is a wonderful product, and we'd lean toward the cloud version unless you enjoy running servers.

#### Plausible pricing

- **Community Edition:** free
- **Starter:** $9 a month
- **Growth:** $14 a month
- **Business:** $19 a month

Cloud prices are for up to 10,000 pageviews a month. See [Plausible's pricing](https://plausible.io/#pricing).

### 4. Rybbit

**Best for:** A modern dashboard with session replay
**Pricing:** Free to self-host, or from $19 a month in the cloud
**Website:** [rybbit.com](https://rybbit.com/)

![Rybbit's dashboard, as shown on its homepage](images/rybbit.webp)

Rybbit is one of the newer names here, and it already has more than 13,000 stars on GitHub. The dashboard feels current, and there's a lot behind it: funnels, journeys, error tracking and a globe that shows visits as they happen.

Even its smaller cloud plan includes funnels and retention, which some others save for their top tier.

Here are Rybbit's main features:

- Traffic, goals and funnels without cookies (Standard)
- Journeys, retention and user profiles (Standard)
- Page speed and error tracking (Standard)
- Session replays (Pro)
- Unlimited websites and team members (Pro)

A few things to weigh up:

- Rybbit's GitHub page lists page speed reports as cloud only. Custom dashboards and SQL queries come with the cloud version too, and when you self-host you'd have to build part of the app yourself to get them.
- The 7-day trial asks for a card.
- A younger project has had less time to prove itself, so keep a backup of your data.

Overall, Rybbit is a great pick if older open source tools feel dated to you.

#### Rybbit pricing

- **Self-hosted:** free
- **Standard:** $19 a month, or $13 a month billed yearly
- **Pro:** $39 a month, or $26 a month billed yearly

Those are for 100,000 pageviews a month. See [Rybbit's pricing](https://rybbit.com/pricing).

### 5. PostHog

**Best for:** Product teams with developers
**Pricing:** Free for 1 million events a month, then pay for what you use
**Website:** [posthog.com](https://posthog.com/)

![PostHog's web analytics page](images/posthog.webp)

PostHog goes well past website traffic. Along with web analytics, it covers what people do inside your product, session recordings, surveys and feature flags, which let you switch a feature on for some users only.

Most of the code is MIT licensed. One folder in the project, for enterprise features, has its own separate license.

Here are PostHog's main features, each with a free monthly allowance in the cloud:

- 1 million analytics events
- 5,000 session recordings
- 1 million feature flag requests
- 1,500 survey responses

A few things to weigh up:

- PostHog is open about the fact that [self-hosting isn't officially supported](https://posthog.com/docs/self-host). It suggests a server with 16 GB of memory, which is far more than most tools here need.
- It's a developer's tool first, and the number of menus shows it.

Overall, love it for the open code and the generous free plan, and plan on using the cloud version. If product usage is your main interest, see our list of [product analytics tools](#best-product-analytics-tools).

#### PostHog pricing

- **Free:** 1 project and one year of data
- **Pay-as-you-go:** the same allowance, then from $0.00005 for each extra event

See [PostHog's pricing](https://posthog.com/pricing).

### 6. OpenPanel

**Best for:** Web and product analytics with nothing held back
**Pricing:** Free to self-host, or from $2.50 a month in the cloud
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

OpenPanel makes a promise we like: the self-hosted version has the same features as the cloud, and there's no enterprise edition with the best parts tucked away. You do get new releases a little later than cloud customers.

It mixes simple traffic reports with deeper tools, such as funnels, retention and profiles of individual users.

Here are OpenPanel's main features, all of them in both versions:

- Traffic, sources and pages without cookies
- Funnels, retention and cohorts
- Session replay
- Revenue tracking
- Alerts in Slack or Discord

A few things to weigh up:

- A self-hosted copy sends OpenPanel a small daily message with your dashboard address and event count. You can turn that off with one setting.
- Its newest version, 3, was out for paying supporters first when we checked, so make sure you're reading the instructions for the version you have.
- The cheapest plan covers 5,000 events, which goes quickly on a growing site.

Overall, OpenPanel is a strong match if you dislike surprises about what's included.

#### OpenPanel pricing

- **Self-hosted:** free, with no event limit
- **5,000 events:** $2.50 a month
- **100,000 events:** $20 a month

See [OpenPanel's pricing](https://openpanel.dev/pricing).

### 7. Swetrix

**Best for:** Traffic, errors and speed in one place
**Pricing:** Free to self-host, or from $19 a month in the cloud
**Website:** [swetrix.com](https://swetrix.com/)

![Swetrix's web analytics features, as shown on its homepage](images/swetrix.webp)

Swetrix answers a question that's easy to miss: did visitors leave because of the page, or because the page broke? It tracks JavaScript errors and loading speed next to your traffic, so you can see all of it for the same day.

The script is under 5 KB and works without cookies.

Here are Swetrix's main features on its cloud plans:

- Traffic, campaigns, events and goals (Standard)
- Funnels and single-visit timelines (Standard)
- Error tracking and page speed (Standard)
- Alerts by email, Slack, Telegram or Discord (cloud only)
- Session replays, feature flags and A/B tests (Plus)

A few things to weigh up:

- Revenue reports, experiments, alerts and email reports are only in the cloud version.
- Updating a self-hosted copy usually includes a database step you run by hand, so make a backup first.
- The cloud trial lasts 14 days and needs a payment method.
- It has a smaller following than Umami or Matomo, which means fewer tutorials when you're stuck.

Overall, Swetrix makes good sense for small software teams who'd otherwise pay for an error tracker as well.

#### Swetrix pricing

- **Community Edition:** free to self-host
- **Standard:** $19 a month for 10 websites
- **Plus:** $39 a month for 100 websites

Cloud prices are for 100,000 events a month, with 17% off yearly. See [Swetrix's pricing](https://swetrix.com/pricing).

### 8. GoatCounter

**Best for:** Personal sites and tiny servers
**Pricing:** Free, supported by donations
**Website:** [goatcounter.com](https://www.goatcounter.com/)

![GoatCounter's live demo, with visits to its maker's own website](images/goatcounter.webp)

GoatCounter is made by one developer, and it has a lot of charm. The page looks plain because it's trying to be clear, and it works well with screen readers, which few analytics tools talk about.

You can use the hosted version without paying. The maker asks that you keep it to reasonable use, and says personal websites and small to medium businesses are fine.

Here are GoatCounter's main features, all of them free:

- Pages, referring sites, browsers, locations and campaigns
- No cookies, and a script of about 3.5 KB
- A tracking pixel for pages without JavaScript
- Import from server log files
- Full export of your data

A couple of things to weigh up:

- It stores totals, so you can't combine reports. You can see how many people used Firefox and how many came from a certain site, though not how many did both.
- There are no funnels, revenue reports or replays.

Overall, GoatCounter is perfect for a blog, and if it serves you well, a small donation is a kind way to say thanks.

#### GoatCounter pricing

- **Hosted:** free for reasonable use
- **Self-hosted:** free

Read more on [GoatCounter's website](https://www.goatcounter.com/).

## What's missing from the open version?

This is the question we'd ask first, so here it is in one place:

| Tool | What you give up when you host it yourself |
|---|---|
| Umami | Email reports and the streaming API |
| Matomo | Some features, such as funnels, become paid add-ons |
| Plausible | Funnels, user journeys, revenue goals, single sign-on, advanced bot filtering |
| Rybbit | Page speed reports. Custom dashboards and SQL too, unless you build them in |
| PostHog | Official support |
| OpenPanel | A little time, since releases arrive later |
| Swetrix | Revenue reports, experiments, AI, alerts and email reports. Session replays need your own file storage |
| GoatCounter | Nothing that we could find |

## How to choose

- **You want the safest all-round start:** Umami.
- **You need the most features:** Matomo for websites, PostHog for products.
- **You want the calmest report:** Plausible, or GoatCounter for a personal site.
- **You want replays too:** Rybbit or OpenPanel.
- **You also want to catch errors:** Swetrix.

It also helps to be honest about why you want open source. If the reason is trust, a hosted version of an open tool gives you that with far less work. If the reason is keeping data on your own machine, you'll need to host it. And if cookies are the main worry, our list of [cookieless analytics tools](#best-cookieless-analytics-tools) may be the shorter path.

## FAQs

### Is open source web analytics really free?

The code is. If you host it, you'll pay for a server and spend some time on updates. If you'd rather skip that, Umami, PostHog and GoatCounter all have a hosted version you can use for free within limits.

### What is the best open source alternative to Google Analytics?

Matomo is the closest in features. Umami and Plausible are easier to read, and most small websites won't miss what they leave out.

### Is open source software safe for visitor data?

Open code lets more people spot problems, and that helps. Safety also depends on how it's run. A self-hosted tool that hasn't been updated for a year can be riskier than a well-kept hosted one.

### Can I see revenue in these tools?

Several can record a sale, including Umami, OpenPanel and Plausible's Business plan. None of them is focused on subscription numbers such as churn. Our own tool, PulseARR, does that for businesses on Stripe. It's a hosted product with closed code, so it would sit alongside one of these.

### Can I move my data to another tool later?

Often, yes. Plausible and GoatCounter both let you export your data, for example. Before you commit, try the export button once and open the file, so you know what you'd be taking with you.

## Where to go from here

Open two live demos side by side and look for the same thing in each, such as your most-read page from last week. Matomo, Plausible and GoatCounter all have public ones. You'll feel the difference in a couple of minutes.

Then choose one, and if you end up loving it, tell the people who make it. Open source runs on that more than you'd think.
