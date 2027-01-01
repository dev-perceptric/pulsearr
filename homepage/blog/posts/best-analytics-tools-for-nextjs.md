---
title: 8 Best Analytics Tools for Next.js in 2027
description: Compare 8 analytics tools for Next.js by setup, route tracking, ad blockers and price, so you can add one to your layout and trust the numbers.
publish: 2027-01-04T10:46:00-05:00
---

Adding analytics to a Next.js app can take five minutes, and with the right tool you'll never have to think about route changes again. This guide will help you choose that tool and avoid the few mistakes that make the numbers wrong.

Next.js is a little different from an ordinary website. Pages change without a full reload, some of your code runs on a server, and your preview deployments look a lot like the real thing. Most analytics tools handle this well now. They just handle it in different ways, and some of the settings are easy to miss.

So for each of these 8 tools we've looked at the part you'll touch as a developer: how it goes into your project, whether page changes are counted for you, and what it costs once your side project stops being small.

One thing to say up front: PulseARR, the first tool here, is ours. Please take that pick with a grain of salt. It's built for SaaS apps that bill through Stripe, and several others below are better for a blog or a docs site. Prices and features come from each company's own website, checked on December 29, 2026.

## What makes analytics different in Next.js?

Three things trip people up. None of them is hard once you know about it.

### Page changes that don't reload

When someone clicks a normal link, the browser loads a whole new page, and an analytics script starts again. When they click a `next/link`, Next.js swaps the content and changes the address. The script is already running, so it has to notice the change by itself.

Every tool on this list can do that. With most of them it's automatic. With OpenPanel you turn on a setting, with Fathom you paste in a short component, and with Google Analytics it's worth checking that one box is ticked.

### Code that runs in two places

Analytics scripts need a browser. If you call one from a server component, there's no browser there, and you'll get an error or silence. That's why most guides ask you to put a small client component in your root layout, the file that wraps every page.

Some events are better sent from the server, though. A payment confirmed by a webhook is a good example, because the customer may have closed the tab by then. PostHog, OpenPanel and a few others have a server library for this.

### Ad blockers

Developers tend to like ad blockers, and many of those stop well-known analytics scripts. If your audience is technical, your numbers may look too low. The usual fix is a proxy: your own domain passes the requests along to the analytics tool. Several tools here have a guide for Next.js or Vercel.

## 8 best analytics tools for Next.js in 2027

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| PulseARR | SaaS apps that bill through Stripe | 2,500 events, no time limit | $9 for 10,000 events |
| Vercel Web Analytics | Apps already hosted on Vercel | 50,000 events a month | $0.03 per 1,000 events, on Pro |
| PostHog | Product analytics, flags and replays together | 1 million events a month | Pay for what you use |
| Plausible | Marketing sites, blogs and docs | 30-day trial | $9 for 10,000 pageviews |
| OpenPanel | Web and product analytics at a low price | 30-day trial, or self-host | $2.50 for 5,000 events |
| Umami | Running it yourself on a stack you know | 100,000 events a month | $20 for 1 million events |
| Google Analytics | Teams that run Google Ads | Free | Analytics 360, price from sales |
| Fathom | Many small projects on one bill | 7-day trial | $15 for 100,000 pageviews |

### 1. PulseARR

**Best for:** SaaS apps that bill through Stripe
**Pricing:** Free for your first 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![Channels in the PulseARR live demo, with new MRR beside each one](images/pulsearr-channels.webp)

A lot of Next.js apps are young SaaS products, and the question their founders keep asking is which post, launch or search brought in the people who pay. That's the one PulseARR was made to answer.

It has its own Next.js guide. You paste the script inside the `<head>` of your root layout, in `app/layout.tsx`, and connect Stripe with read-only access. Moves between pages are counted for you. Visits on localhost aren't, so your own testing stays out of the numbers.

Then each paying customer is matched to the visit that first brought them, and you see new MRR (the monthly revenue from subscriptions) beside every channel.

Here are PulseARR's main features:

- New MRR by channel, campaign, first page, country and device (every plan)
- Each person's path from first page to first payment (every plan)
- Custom goals, such as a trial started (every plan)
- 17 subscription metrics, including churn and lifetime value (every plan)
- An MCP server, so Claude or ChatGPT can answer questions about your numbers (every plan)

Here's what we'd want you to know before you pick it:

- Use plain script tags, as the guide shows. `next/script` starts after your page's own code, so a name you send as the page opens could be lost.
- Preview deployments on a `vercel.app` address aren't counted. Only the domain you added and its subdomains are.
- It follows people up to the payment. For what they do inside your app, pair it with PostHog.
- It works with Stripe only and gives credit to the first visit.
- It uses first-party cookies, and the script can wait for consent.
- It's in private beta, so your spot may take a little while.

Overall, it's worth a look once your app takes money. Before then, one of the free options below will do everything you need.

#### PulseARR pricing

- **Free:** your first 2,500 events in total, on one website
- **Analytics:** $9 a month for 10,000 events, or $19 for 100,000, with up to 20 websites

Yearly billing takes 20% off. See the [pricing page](https://pulsearr.com/pricing/).

### 2. Vercel Web Analytics

**Best for:** Apps already hosted on Vercel
**Pricing:** Free for 50,000 events a month, then $0.03 per 1,000 events on Pro
**Website:** [vercel.com](https://vercel.com/docs/analytics)

![The Web Analytics dashboard, as shown in Vercel's docs](images/vercel-web-analytics.webp)

Vercel makes Next.js, so it's no surprise that its analytics slot in neatly. You turn it on in your project's dashboard, install the `@vercel/analytics` package and add its component to your root layout. Page changes are tracked without any more work.

It doesn't use cookies. Each visitor gets a hash, which is a scrambled code made from the request, and it resets after a day.

Here are Vercel Web Analytics' main features:

- Visitors, page views, bounce rate, top pages and referrers (Hobby)
- Country, device and browser breakdowns (Hobby)
- Custom events, such as a button click (Pro)
- 12 months of reports (Pro), or 24 with the Plus add-on
- A script address that varies, which makes collection more reliable (version 2 of the package)

A few things to weigh up:

- On Hobby you can only look back one month, and custom events aren't included.
- If a Hobby project goes past 50,000 events, collection carries on for 3 days and then pauses for 7.
- Events from all your projects share the same allowance.

Overall, it's the quickest way to get traffic numbers for a project on Vercel. You may outgrow it when you start asking what visitors did next.

#### Vercel Web Analytics pricing

- **Hobby:** 50,000 events a month, free
- **Pro:** $0.03 per 1,000 events, counted against the usage credit in your Pro plan
- **Web Analytics Plus:** another $10 a month for the team

See [Vercel's limits and pricing](https://vercel.com/docs/analytics/limits-and-pricing).

### 3. PostHog

**Best for:** Product analytics, feature flags and replays together
**Pricing:** Free for 1 million events a month, then pay for what you use
**Website:** [posthog.com](https://posthog.com/)

![PostHog's web analytics page](images/posthog.webp)

PostHog has a very thorough Next.js guide. It covers the App Router, the Pages Router and server code, and there's an install wizard if you'd like some help.

You start it from `instrumentation-client.ts`, a file Next.js runs before the rest of your browser code. For server events there's a separate Node library. The guide explains the setting that sends each event right away, which matters because a serverless function can freeze as soon as it has replied.

Here are PostHog's main features, each with a free monthly allowance:

- Web and product analytics, including funnels and retention
- 5,000 session recordings
- 1 million feature flag requests, for turning features on for some users
- 100,000 tracked errors
- 1,500 survey responses

A few things to weigh up:

- If your app sets a Content Security Policy, you'll need to allow PostHog's domains. Miss it and events fail without a visible error.
- Reading a flag in the browser can cause a hydration error, where the server and browser versions of a page disagree. The guide shows how to pass the flag down from the server.
- It's a big tool. For a five-page site, it's more than you need.

Overall, PostHog is the one we'd point most product teams to when the question is how people use the app itself.

#### PostHog pricing

- **Free:** 1 project, one year of data
- **Pay-as-you-go:** the same free allowance, 6 projects, two years of data

Extra events cost from $0.00005 each, or $0.000198 if they're tied to a known person. See [PostHog's pricing](https://posthog.com/pricing).

### 4. Plausible

**Best for:** Marketing sites, blogs and docs
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

For the public side of a Next.js project, Plausible gives you a clear one-page report and no cookies. Its [Next.js guide](https://plausible.io/docs/nextjs-integration) was updated this month and offers two routes: an official npm package, or a script tag in your layout.

The package suits you if you like to pin versions and want typed events. The script tag is quicker. Try to use only one of them, since having both would count each page twice.

Here are Plausible's main features:

- Automatic pageviews for `next/link` navigation (Starter)
- Goals and custom events (Starter)
- Email and Slack reports (Starter)
- Up to 3 websites (Growth)
- Funnels and user journeys (Business)

A couple of things to weigh up:

- A change in the query string alone, such as moving to `?page=2`, isn't counted as a new pageview.
- You need to create each custom event as a goal in Plausible as well, or it won't show in the dashboard.

There's also a guide for serving it from your own domain, which helps with ad blockers.

Overall, it's a lovely match for content. You'll spend very little time looking after it.

#### Plausible pricing

- **Starter:** $9 a month for one website
- **Growth:** $14 a month
- **Business:** $19 a month

These are for up to 10,000 pageviews a month. See [Plausible's pricing](https://plausible.io/#pricing).

### 5. OpenPanel

**Best for:** Web and product analytics at a low price
**Pricing:** From $2.50 a month, or free if you host it yourself
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

OpenPanel sits between Plausible and PostHog. You get a tidy traffic page, and behind it there are funnels, retention and user profiles. The code is open source, and the paid cloud starts lower than anything else here.

Its `@openpanel/nextjs` package is nicely thought through. There's a component for your layout, a hook for client components, a server version, and a ready-made route handler that acts as the proxy we talked about earlier.

Here are OpenPanel's main features, all of them on every plan:

- Traffic reports without cookies
- Funnels, retention and user profiles
- Session replay
- Revenue tracking
- Unlimited websites and team members

A few things to weigh up:

- Page tracking in the Next.js component is off by default. Set `trackScreenViews` to true, or you'll wonder where your visits went.
- When you use up your plan's events, new ones wait for the next period.
- Server events use your server's location unless you pass along the visitor's.

Overall, it's great value for a small team that wants product analytics without a large tool to learn.

#### OpenPanel pricing

- **5,000 events:** $2.50 a month
- **100,000 events:** $20 a month
- **1 million events:** $90 a month

VAT is added where it applies. See [OpenPanel's pricing](https://openpanel.dev/pricing).

### 6. Umami

**Best for:** Running it yourself on a stack you know
**Pricing:** Free plan available, paid from $20 a month
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

Umami is itself a Next.js app. If you decide to host it, you'll be working with things you already understand: a Next.js project and a PostgreSQL database. There's even a guide for [running it on Vercel](https://umami.is/docs/guides/running-on-vercel).

You don't have to host it, of course. The free cloud plan covers 100,000 events a month on one website. Either way, you add one script tag, and page changes are picked up without any extra setup.

Here are Umami's main features:

- Funnels, journeys, goals and retention (Hobby)
- Revenue reports (Hobby)
- API and MCP access (Pro)
- Up to 20 websites (Pro)
- Session replays and heatmaps (Business)

A couple of things to weigh up:

- The free plan keeps 6 months of data and pauses if you go over the limit.
- On a shared network, two people with the same browser can be counted as one. You can pass a user ID to tell signed-in people apart.

Overall, Umami is a joy for developers who like owning their tools. Our guide to [self-hosted analytics tools](#best-self-hosted-analytics-tools) covers what hosting involves.

#### Umami pricing

- **Hobby:** free
- **Pro:** $20 a month for 1 million events
- **Business:** $200 a month for 10 million events

See [Umami's pricing](https://umami.is/pricing).

### 7. Google Analytics

**Best for:** Teams that run Google Ads
**Pricing:** Free, with a paid enterprise version
**Website:** [marketingplatform.google.com](https://marketingplatform.google.com/about/analytics/)

![The Google Analytics features page](images/google-analytics.webp)

Next.js has its own helper for Google Analytics. You install `@next/third-parties`, import the `GoogleAnalytics` component and put it in your root layout with your measurement ID. It loads the script after the page becomes interactive, which is kinder to your load time.

It's a good fit when a marketing teammate already works in Google Analytics, or when your ad budget goes to Google.

Here are Google Analytics' main features, all in the free version:

- Reports across websites and apps
- Funnel explorations with up to 10 steps
- Custom events, sent with a small `sendGAEvent` function
- Connections to Google's advertising tools

A few things to weigh up:

- Route changes are counted only if Enhanced Measurement is on, with the box for browser history changes ticked. The [Next.js docs](https://nextjs.org/docs/app/guides/third-party-libraries) show where to look.
- If you also send pageviews by hand, you'll count them twice.
- Next.js still calls the helper library experimental.

Overall, choose it for the ads connection. If you don't need that, a lighter tool will be nicer to live with.

#### Google Analytics pricing

- **Google Analytics:** free
- **Analytics 360:** sold through Google's sales team

Start from the [Google Analytics website](https://marketingplatform.google.com/about/analytics/).

### 8. Fathom Analytics

**Best for:** Many small projects on one bill
**Pricing:** From $15 a month, with a 7-day free trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's public demo dashboard](images/fathom.webp)

If you ship something new every other month, Fathom lets you add each project without a new subscription. Every plan includes 50 websites and all the features.

Setup uses `fathom-client`, a small package made by the founder of SavvyCal. You write a short client component that loads Fathom and reports each route change, and the [guide](https://usefathom.com/docs/integrations/next) gives you the code to copy.

Here are Fathom's main features, all of them on every plan:

- One-screen dashboard without analytics cookies
- Events, including the value of a sale
- Google Search Console connection
- Unlimited team members

A couple of things to weigh up:

- There's a bit more code to paste than with the others, because your component listens for route changes itself.
- The package comes from the community, so look at its page when you upgrade Next.js.

Overall, Fathom is a calm choice for people with a folder full of projects.

#### Fathom pricing

- **100,000 pageviews:** $15 a month
- **200,000 pageviews:** $25 a month
- **500,000 pageviews:** $45 a month

See [Fathom's pricing](https://usefathom.com/pricing).

## What would 100,000 events a month cost?

Here's one app with 100,000 pageviews and events a month, on one website:

| Tool | A month | Worth knowing |
|---|---|---|
| PostHog | $0 | Well inside the free million |
| Umami Hobby | $0 | Right at the limit |
| Google Analytics | $0 | |
| Vercel on Pro | $3 in usage | You also pay for the Pro plan |
| Fathom | $15 | Covers 49 more websites |
| PulseARR | $19 | Covers up to 20 websites |
| Plausible Starter | $19 | One website |
| OpenPanel | $20 | Unlimited websites |

At this size the prices are close enough that fit matters more. They spread apart later, so try your expected traffic for next year on each pricing page before you settle.

## How to choose

- **You host on Vercel and want traffic numbers today:** turn on Vercel Web Analytics.
- **You want to know how people use your app:** go with PostHog, or OpenPanel if you'd like something smaller.
- **Your project is mostly content:** Plausible or Fathom.
- **You sell subscriptions through Stripe:** PulseARR shows you which visits turned into revenue.
- **You want to run it yourself:** Umami.

A common setup is one tool for the public site and one for the product. Our list of [website analytics tools](#best-website-analytics-tools) covers the first job in more depth.

## FAQs

### Where do I put an analytics script in the App Router?

In your root layout, usually `app/layout.tsx`. It wraps every page, so the script loads once and stays. If your project has more than one root layout, add it to each of them. PostHog is the exception, because it starts from `instrumentation-client.ts`.

### Why am I seeing double pageviews?

The usual cause is two trackers doing the same job. Look for a script tag and a package both installed, or for code that sends pageviews by hand while the tool is also doing it. React's Strict Mode can also run setup code twice while you're developing, and that doesn't happen in production.

### How do I keep my own visits out?

Several tools ignore localhost for you, including Plausible and PulseARR. For preview deployments, check whether the tool limits tracking to certain domains. Umami has a setting for that, called `data-domains`.

### Do analytics slow down a Next.js site?

Each script adds something, and small ones add very little. PulseARR's is about 3 KB, for example. It helps to load scripts without blocking the page and to stop at two tools.

### Is Vercel Web Analytics the same as Speed Insights?

No. Web Analytics counts visitors and pages. Speed Insights is a separate Vercel product that measures how fast your pages feel.

## Where to go from here

Pick one tool and add it to your root layout today. Once it's live on your real domain, click through three pages of your site and check that all three show up. That one small test catches nearly every Next.js tracking problem.

If your app takes payments and you're curious which visits lead to them, the [PulseARR live demo](https://app.pulsearr.com/demo/channels) is open without an account. Good luck with the build, and we hope your first real visitor shows up on that chart soon.
