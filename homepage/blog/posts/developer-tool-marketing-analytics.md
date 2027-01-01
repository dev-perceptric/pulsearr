---
title: 7 Best Analytics Tools for Developer Tool Companies (2027)
description: Developers block trackers and live in your docs. 7 analytics tools for developer tool companies, with proxy options, prices and a way to size the gap.
publish: 2027-03-02T08:52:00-05:00
---

If you sell to developers, somewhere between a few percent and a third of your visitors may be missing from your analytics. They block trackers, and they're proud of it. Then they spend 40 minutes in your docs, copy an install command, and sign up three weeks later by typing your address from memory.

So the usual advice doesn't quite work for you. You need a tool that survives ad blockers, treats docs as marketing, and doesn't annoy people who read your page source for fun. For most developer tool companies, we'd start with **PostHog** behind a proxy. For docs alone, **Plausible**. To learn which pages and communities bring paying teams, we'd add **PulseARR**, which is our own product and has a weakness with ad blockers that we'll explain.

Prices and features were checked on January 1, 2027 on each company's website.

## Find out how much you're missing

Every vendor quotes a different figure. PostHog says [about one in three internet users has an ad blocker](https://posthog.com/docs/advanced/proxy). Plausible says that without a proxy you'd typically miss [5% to 25% of visits, depending on your audience](https://plausible.io/docs/proxy/introduction). You don't have to guess where you fall, because you've got a list nobody can block: your own sign-ups.

1. Count last month's new accounts in your database. Say it's 200.
2. Count how many your analytics tool saw signing up. Say it's 148.
3. Divide: 148 ÷ 200 = 74% seen, so about 26% are missing.

Those numbers are invented, and the method is real. Now you have a correction. If the same tool reports 3,000 docs readers, the truth is likely nearer 3,000 ÷ 0.74, or about 4,050.

Then decide if it matters. To compare two blog posts, it doesn't, since both lose readers at a similar rate. To compare Hacker News with Google Ads, it does. One crowd blocks far more than the other, so the channel you love most will look the weakest.

## Three ways around the gap

- **A proxy.** Your own domain passes the requests along, so blockers don't recognize them. It takes an hour, and a few tools do it for you.
- **Counting on the server.** Your server reports each page view. There's nothing in the browser to block. Bots will need filtering.
- **Asking.** "How did you hear about us?" in your sign-up form, as free text. No blocker can stop it, and developers give surprisingly precise answers, such as the name of the podcast. We've written more about [tracking sign-up sources](#track-signup-source).

A word about respect. Someone with a blocker has told you something. A proxy for anonymous page counts is widely accepted. Using one to follow named people who've opted out is a good way to end up in an angry thread. Say what you collect on your privacy page, and keep it small.

## 7 best analytics tools for developer tool companies compared

| Tool | Best for | Answer to ad blockers | Free option | Paid from |
|---|---|---|---|---|
| PostHog | Docs, site and product together | Managed proxy, free in the cloud | 1 million events a month | Pay per use |
| Plausible | Docs and blog traffic | Proxy guides | 30-day trial | $9 a month |
| PulseARR | Which channels bring paying teams | None documented | 2,500 events in total | $9 a month |
| Pirsch | Counting from your server | Server-side tracking | 30-day trial | $6 a month |
| Scarf | Package downloads and companies | Works outside the browser | Starter plan | $1,250 a month, billed yearly |
| Google Search Console | Error messages people search for | No script at all | Everything | Free |
| Umami | Open source on your own domain | Host it on your domain | 100,000 events a month | $20 a month |

### 1. PostHog

**Best for:** One tool from the docs to the dashboard
**Pricing:** Free for 1 million events a month, then pay per use
**Website:** [posthog.com](https://posthog.com/)

![PostHog's product analytics page](images/posthog-product-analytics.webp)

PostHog sells to developers itself, so it has run into every problem on this page. Its cloud version includes a [managed proxy](https://posthog.com/docs/advanced/proxy): you add one DNS record, and events go through your own subdomain. PostHog says that usually brings in 10% to 30% more of them.

It also joins the two halves of your funnel. You can see that someone read the quickstart, signed up, made an API key and sent a first request, in one chart.

Here are PostHog's main features, each with a free monthly amount:

- Web and product analytics, with SQL
- A managed proxy
- Server libraries, so API calls can be events too
- Feature flags, recordings and error tracking

Worth knowing before you choose:

- Don't send every API request as an event. A customer with a busy script can create a million in a day. Send one event for each user each day, with a count.
- Seeing revenue by channel takes some building.

Overall, it's the natural first choice, and your own engineers won't complain about it.

#### PostHog pricing

The first million events each month are free. Our [PostHog pricing guide](#posthog-pricing) covers what happens next, and the source is [PostHog's pricing page](https://posthog.com/pricing).

### 2. Plausible

**Best for:** Docs and blogs, with nothing to hide
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Developers know Plausible and tend to like it. It's open source, sets no cookies, and the script is small. You can even make your dashboard public, as Plausible does with its own. For a developer audience, that says more than a privacy page.

It has a [proxy guide](https://plausible.io/docs/proxy/introduction) for most setups, including Nginx, Cloudflare and Vercel.

Here are Plausible's main features:

- Traffic, sources and pages on one screen (Starter)
- Outbound link and file download tracking (Starter)
- Goals, such as "copied the install command" (Starter)
- Funnels (Business)

Worth knowing before you choose:

- A reader who returns tomorrow is a new visitor. Your long road from docs to sign-up won't show as one path.
- The docs, blog and app on separate domains may need separate sites, and Starter has one.

Overall, it's the best pick if your main question is which docs pages get read.

#### Plausible pricing

- **Starter:** $9 a month for one site
- **Growth:** $14 a month for 3 sites
- **Business:** $19 a month for 10 sites

Those cover 10,000 pageviews a month. See [Plausible's pricing](https://plausible.io/#pricing).

### 3. PulseARR

**Best for:** Learning which communities and pages turn into subscriptions
**Pricing:** Free for 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![PulseARR's channels page, with new revenue beside each source](images/pulsearr-channels.webp)

A launch on Hacker News can bring 9,000 visitors and 3 customers. One Stack Overflow answer can bring 80 visitors and 4. We make PulseARR so you can see that difference, because it puts new Stripe revenue next to each source, and next to the first page people read. A docs page that wins customers gets the credit it deserves.

Let's be open about the weak spot. We don't have a documented proxy, so a visitor who blocks our script stays unseen. If they pay, the revenue is still counted, because it comes from Stripe. It shows up without a source. For an audience of developers, expect a bigger "unknown" row than a bakery would have.

Here are PulseARR's main features:

- New monthly revenue by source and first page (every plan)
- Churn and lifetime value by channel (every plan)
- A read-only MCP server, so you can ask from your editor (every plan)
- 20 websites, which covers docs, blog and app (Analytics)

Worth knowing before you choose:

- It works with Stripe only, and it can't read usage from your API.
- It isn't open source.
- It's in private beta, free for now, sometimes with a wait.

Overall, use it next to tool 1 or 2. They count readers, and it tells you which of them became customers.

#### PulseARR pricing

- **Free:** 2,500 events in total
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000, $29 for 200,000

See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 4. Pirsch

**Best for:** Page counts that no blocker can touch
**Pricing:** From $6 a month, with a 30-day free trial
**Website:** [pirsch.io](https://pirsch.io/)

![Pirsch's public dashboard for its own website](images/pirsch.webp)

Pirsch has a script like everyone else. It also lets your server send the page views, with libraries and an [API for that](https://docs.pirsch.io/). Nothing runs in the browser, so there's nothing to block, and your page loads a little quicker.

For docs, there's an integration with Docusaurus, which many developer tools use.

Here are Pirsch's main features:

- Server-side tracking and an API (Standard)
- Events, goals and up to 50 websites (Standard)
- Unlimited teammates (Standard)
- Funnels and A/B tests (Plus)

Worth knowing before you choose:

- Docs served from a static host have no server of their own. You'd need the script, or a small function in front.
- Events count toward your page views.

Overall, it's cheap, private and well suited to people who'd enjoy setting it up.

#### Pirsch pricing

- **Standard:** $6 a month for 10,000 page views
- **Plus:** $12 a month
- **Enterprise:** custom

See [Pirsch's pricing](https://pirsch.io/pricing).

### 5. Scarf

**Best for:** Open source projects with lots of downloads and few sign-ups
**Pricing:** Free to start, then from $1,250 a month, billed yearly
**Website:** [about.scarf.sh](https://about.scarf.sh/)

![The Scarf homepage](images/scarf.webp)

Your most serious users may never visit your website. They run `docker pull` inside a build system, 400 times a day. No web analytics tool will see that, and Scarf will. It sits in front of your packages and files, counts the downloads, and works out which companies they came from.

It supports Docker, npm, PyPI, Homebrew and others, and it has a cookie-free pixel for docs pages.

Here are Scarf's main features:

- Download tracking across many registries (Starter)
- Docs pixels and unlimited seats (Starter)
- Company names behind the usage, 3 free each month (Starter)
- CRM connections (add-on for Basic, included in Premium)

Worth knowing before you choose:

- Collecting data is free. You pay to reveal companies, from $3 each on a monthly basis.
- Starter keeps three months of data.
- The next plan is a big jump, and it's made for teams with salespeople.

Overall, it's the one to get if your product is an open source package and you sell a paid version to companies.

#### Scarf pricing

- **Starter:** $0, with credits you can buy
- **Basic:** $1,250 a month
- **Premium:** $5,000 a month

Basic and Premium are billed yearly. See [Scarf's pricing](https://about.scarf.sh/pricing).

### 6. Google Search Console

**Best for:** The exact words developers type when they're stuck
**Pricing:** Free
**Website:** [search.google.com/search-console](https://search.google.com/search-console/about)

![The Google Search Console page](images/google-search-console.webp)

Developers search for error messages, and they paste them in whole. Search Console shows you those searches, and it can't be blocked, because it uses Google's own data and adds nothing to your site.

Try this. Filter your searches with the regular expression below, and you'll get the ones that sound like someone in trouble:

```
(error|failed|cannot|not working|undefined|vs |alternative|how to)
```

Each one with lots of appearances and few clicks is a docs page waiting to be written.

Here are Search Console's main features, all free:

- Clicks and appearances for every search
- The same by page and country
- Alerts when Google can't read part of your docs
- Filters with regular expressions

Worth knowing before you choose:

- It covers Google alone, and more developers now ask an AI assistant first.
- It ends at the click.

Overall, set it up for your docs today, whatever else you choose.

#### Google Search Console pricing

There's nothing to pay. You only need to prove you own the domain.

### 7. Umami

**Best for:** Running the whole thing on your own subdomain
**Pricing:** Free for 100,000 events a month, then from $20
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

When you host Umami yourself, the script comes from your own domain and the data stays on your server. Many blocker lists won't match it, and you can look a privacy-minded developer in the eye.

It's also a small app with a PostgreSQL database, which is easy work for your team.

Here are Umami's main features:

- Traffic, funnels, goals and journeys (Hobby, or self-hosted)
- Custom events from HTML attributes (Hobby, or self-hosted)
- API access and 20 websites (Pro)
- Recordings and heatmaps (Business)

Worth knowing before you choose:

- Some lists block the usual script name as well. Umami lets you change it when you host it.
- You'll be the one patching it at some point.

Overall, it's a good match for a company whose customers would ask "why don't you host it yourself?"

#### Umami pricing

- **Self-hosted:** free
- **Hobby:** free for one website
- **Pro:** $20 a month for 1 million events

See [Umami's pricing](https://umami.is/pricing).

## What to measure in your docs

Page views are a poor score for docs. A page can be popular because it's helpful, or because everyone's stuck on it. These four events tell you more:

| Event | What it suggests |
|---|---|
| Copied the install command | Real intent, often days before a sign-up |
| Went from a docs page to sign-up | This page sells |
| Searched the docs and clicked nothing | A page is missing |
| Came to an error page from Google | Something is confusing in the product |

The first is the best early sign you'll get from people who never fill in a form. Here's a small version that works with any tool:

```js
// Counts a copy from any block marked <pre data-copy="npm-install">
document.addEventListener("copy", () => {
  const node = document.getSelection()?.anchorNode;
  const el = node instanceof Element ? node : node?.parentElement;
  const block = el?.closest("[data-copy]");
  if (block) track("copied_command", { name: block.dataset.copy });
});
```

Replace `track` with your own tool's function. If your docs have a copy button, call it from there as well, since a button doesn't fire the `copy` event in every setup.

## A setup for each stage

- **Before revenue:** Search Console and Plausible, or PostHog's free plan if the product is live.
- **First customers:** add a "How did you hear about us?" box, and PulseARR once people pay through Stripe.
- **Open source with company users:** add Scarf's free plan and see which names appear.
- **A growing team:** PostHog with the proxy, and the channel report beside it in your weekly meeting.

Two tools are plenty at any stage. Our list of [open source web analytics tools](#best-open-source-web-analytics-tools) has more if being able to read the code is a must for you.

## FAQs

### How do I track developers who use ad blockers?

Use a proxy on your own domain or count page views from your server. Then compare sign-ups in your database with those your tool saw, so you know how much is still missing.

### Is it wrong to get around an ad blocker?

People disagree. Counting anonymous page views through your own domain is common and mild. Following named individuals who tried to opt out is a different matter, and in some places the law has a view too. When in doubt, collect less.

### What should a developer tool company measure?

First successful use of the product, such as a first API call, is the best number for most. Then look at which sources and docs pages bring people who reach it, and which of those pay.

### How do I measure traffic from Hacker News and Reddit?

Use tagged links when you share something yourself, and expect a good share to arrive as direct traffic, since many apps don't pass on the source. Blockers are common in both places, so raise your estimates.

### Can I see which companies use my open source package?

Scarf does this from download data. It can't name everyone, as home connections and cloud build systems hide the company behind them.

Run the sign-up comparison this week. It takes ten minutes and tells you how far to trust every other number you have. Then, when you're curious which readers became customers, [open our demo's channels page](https://app.pulsearr.com/demo) for an idea of what that looks like.
