---
title: 9 Best Heap Alternatives in 2027
description: Heap is part of Contentsquare now, and paid prices aren't public. Compare 9 alternatives with autocapture, clear prices and real free plans.
publish: 2027-02-27T14:12:00-05:00
---

Heap is still called Heap. Its website still works, you can still sign up, and the product still captures every click by itself. What changed is the owner: it's part of the Contentsquare group, the company that also took in Hotjar.

So you don't have to rush. But if you've been asked for a renewal, hit the free plan's 10,000 sessions, or want to see a price before you talk to anyone, it's a good moment to look around. The nearest match for most teams is **PostHog**, because it has autocapture, a large free plan and public prices. If people who don't code will use it most, take **Mixpanel**.

We make PulseARR, which is on this list in last place. It doesn't capture clicks, so it's only right for a small group of Heap users, and we'll say which. Prices and features were checked on January 1, 2027 on each company's site, including [Heap's own pricing page](https://www.heap.io/pricing).

## What you'll miss about Heap

Let's be fair to it first. Heap's big idea was simple and good: record everything, decide later what matters. You can name "clicked Export" today and see how often it happened last spring.

Many tools say "autocapture" now. Three questions show you how close they come:

1. **Does it look back?** If you name an event today, do you see its past? Some only count from now on.
2. **Does it cost extra?** In tools that charge by event, every captured click adds to the bill. Heap charges by session, so clicks don't.
3. **Is it on by default?** In a few tools you have to enable it, and days pass before anyone notices.

Ask those of every tool below. We've noted what we found.

## Turning Heap sessions into events

This trips up nearly everyone who switches. Heap counts sessions, and most others count events. So "we have 10,000 sessions" doesn't tell you what you'd pay elsewhere.

Here's a rough way across. Say a session in your app has 8 page views and 25 clicks.

| What you track | Events in a session | 10,000 sessions | 100,000 sessions |
|---|---|---|---|
| Page views and 5 named actions | 13 | 130,000 | 1.3 million |
| Page views and every click | 33 | 330,000 | 3.3 million |

The 8 and 25 are made up, so use your own. The lesson holds, though. At 100,000 sessions, capturing everything would put you in the paid range of Mixpanel and Amplitude, at roughly $94 to $281 a month. Picking five actions keeps you under both free limits with a card on file.

## 9 best Heap alternatives compared

| Tool | Best for | Captures clicks itself | Free option | Paid from |
|---|---|---|---|---|
| PostHog | Developers | Yes | 1 million events a month | Pay per use |
| Mixpanel | People who don't code | Yes, once enabled | 1 million events a month | $0, then by usage |
| Amplitude | Product teams with time to explore | Yes, once enabled | 2 million events a month | $0, then by usage |
| Pendo | In-app guides | Yes | 500 active users | Not public |
| Fullstory | Frustrated visitors | Yes | 30,000 sessions a month | Not public |
| Contentsquare | Heatmaps, surveys and recordings | Yes | 200,000 sessions a month | $49 a month |
| OpenPanel | A small, fixed bill | Links and tagged buttons | Self-host | $2.50 a month |
| Userpilot | Onboarding without code | On Growth | 14-day trial | $299 a month, billed yearly |
| PulseARR | Revenue by channel | No | 2,500 events in total | $9 a month |

### 1. PostHog

**Best for:** Most small software teams leaving Heap
**Pricing:** Free for 1 million events a month, then pay per use
**Website:** [posthog.com](https://posthog.com/)

![PostHog's product analytics page](images/posthog-product-analytics.webp)

PostHog's web script collects clicks, form activity and page views from the start, as Heap's does. Its toolbar lets you point at a button on your own site and turn it into a named action, and those actions [apply to past events too](https://posthog.com/docs/data/actions). So you keep the habit of asking first and naming later.

Around that, you get recordings, feature flags, surveys and error tracking. Heap sells recordings and heatmaps as extras on its Pro plan.

What you get with PostHog, each with a free monthly amount:

- Autocapture, funnels, retention and paths
- 5,000 web recordings, plus heatmaps
- Flags and A/B tests
- SQL, for questions the menus can't handle

What to think about:

- Captured clicks are events, and events from signed-in people start at $0.000248 each after the first million. Turn capture off on busy pages you don't study.
- It's made with developers in mind.

Overall, it's the closest thing to Heap with a price list.

#### PostHog pricing

Both the free and pay-as-you-go plans cost $0 up to 1 million events a month. We walk through what comes after in [PostHog Pricing](#posthog-pricing), and the official numbers are on [PostHog's page](https://posthog.com/pricing).

### 2. Mixpanel

**Best for:** Marketers and product managers who build their own charts
**Pricing:** Free for 1 million events a month
**Website:** [mixpanel.com](https://mixpanel.com/)

![Mixpanel's product analytics page](images/mixpanel.webp)

Mixpanel comes from the opposite school: plan your events, then enjoy clean reports. It added [autocapture](https://docs.mixpanel.com/docs/tracking-methods/autocapture) later, and it stays off until you enable it in the code.

Lots of former Heap teams end up liking this. When you have to choose 10 events, you find out which 10 things you care about.

What you get with Mixpanel:

- Insights, funnels, retention and flows (Free)
- Autocapture, heatmaps and 10,000 recordings a month (Free)
- Unlimited teammates and saved reports (Free)
- Saved user groups and alerts (Growth)

What to think about:

- Reports by account need a paid add-on. Heap has account reports on Pro.
- Its bill can't be capped, so turning on full autocapture with lots of traffic needs watching.

Overall, it's the friendliest of the bunch for a mixed team.

#### Mixpanel pricing

- **Free:** 1 million events a month
- **Growth:** $0 to 2 million events, $94 a month at 3 million, $281 at 5 million
- **Enterprise:** custom

See [Mixpanel's pricing](https://mixpanel.com/pricing/).

### 3. Amplitude

**Best for:** Teams who want to go further into behavior
**Pricing:** Free for 2 million events a month
**Website:** [amplitude.com](https://amplitude.com/)

![Amplitude, as shown on its homepage](images/amplitude.webp)

Amplitude gives you the most free events of the tools here that count them, which softens the move from sessions. Page views, sessions and forms come in by themselves, and [clicks are a setting](https://amplitude.com/docs/data/autocapture) you turn on.

What you get with Amplitude:

- Autocapture, funnels, retention and journeys (Free)
- 10,000 recordings a month (Free)
- Heatmaps, alerts and 20 saved user groups (Plus)
- Conversion drivers, which look for actions linked to success (Growth)

What to think about:

- Ten saved charts for the whole company on Free. Heap's free plan has limits too, and this one you'll feel sooner.
- Your new questions can only look back as far as the events you chose to collect.

Overall, it's a good home for teams who have somebody in charge of product data.

#### Amplitude pricing

- **Free:** 2 million events a month
- **Plus:** $0 to 2 million events, then by usage
- **Growth and Enterprise:** custom

See [Amplitude's pricing](https://amplitude.com/pricing).

### 4. Pendo

**Best for:** Software companies that want to act on what they see
**Pricing:** Free for 500 monthly active users, then by quote
**Website:** [pendo.io](https://www.pendo.io/)

![Pendo's product analytics](images/pendo-analytics.webp)

Pendo shares Heap's best trait. It collects from the day you install it, and you label pages and features later by pointing at them. Then it goes a step further, with messages and walkthroughs you can show inside the product.

What you get with Pendo:

- Analytics you can label after the fact (Free)
- In-app guides (Free)
- Session replay (Core, or an add-on for Base)
- Surveys (Ultimate, or an add-on)

What to think about:

- If hidden prices were your reason to leave Heap, you'll meet them again here.
- It counts people instead of sessions. That's kind to you if each user visits daily.

Overall, it's for larger products where "nobody knows this exists" is a weekly complaint.

#### Pendo pricing

- **Free:** up to 500 monthly active users
- **Base, Core and Ultimate:** custom

See [Pendo's pricing](https://www.pendo.io/pricing/).

### 5. Fullstory

**Best for:** Capturing everything and then watching it
**Pricing:** Free for 30,000 sessions a month, then by quote
**Website:** [fullstory.com](https://www.fullstory.com/)

![Fullstory's funnels and conversions page](images/fullstory-funnels.webp)

Like Heap, Fullstory records what happens without a plan, and it counts sessions. Its free plan covers three times as many, 30,000 a month. The difference is what it does with them. Heap builds charts, and Fullstory builds evidence: recordings, heatmaps and signs of frustration.

What you get with Fullstory:

- Automatic capture with session replay
- Funnels, heatmaps and journey maps
- Lists of rage clicks and other trouble
- Estimates of what a problem costs you

What to think about:

- Ask which plan holds the features you saw in the demo, since the paid plans are all by quote.
- Recordings need more care with privacy than charts do.

Overall, choose it if your team acts faster after seeing a problem than after reading about one.

#### Fullstory pricing

- **Free:** 30,000 sessions a month and 12 months of analytics
- **Business, Advanced and Enterprise:** custom

See [Fullstory's plans](https://www.fullstory.com/plans/).

### 6. Contentsquare

**Best for:** Heatmaps, recordings and surveys from Heap's own family
**Pricing:** Free for up to 200,000 sessions a month, then from $49
**Website:** [contentsquare.com](https://contentsquare.com/)

![Building a funnel in Contentsquare, as shown on its funnel analysis page](images/contentsquare-funnels.webp)

It may seem strange to replace Heap with its owner. But if you mostly used Heap on a marketing site, the plans that used to be Hotjar's could suit you better. They cover far more sessions for free, and there's a price on the next step.

What you get with Contentsquare:

- Funnels, heatmaps and recordings (Free)
- Short surveys (Free)
- Journeys and 13 months of data (Growth)
- Product analytics, sold separately by quote

What to think about:

- Free records up to 5% of sessions and keeps one month.
- Growth starts at just 7,000 sessions, so the price depends a lot on your traffic.

Overall, it's good for website teams, and a poor stand-in for tracking what customers do in an app.

#### Contentsquare pricing

- **Free:** up to 200,000 sessions a month
- **Growth:** $49 a month for 7,000 sessions, or $39 billed yearly
- **Pro and Enterprise:** custom

See [Contentsquare's pricing](https://contentsquare.com/pricing/).

### 7. OpenPanel

**Best for:** A small product with a small budget
**Pricing:** From $2.50 a month, or free to self-host
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

OpenPanel takes a middle path on capture. Page views and clicks on outgoing links come in by themselves, and for other buttons you add a small label in the HTML. You won't have to write tracking code for every button, and you won't be paying for clicks on empty space.

What you get with OpenPanel, all of it on every plan:

- Funnels, retention and user profiles
- Website traffic without cookies
- Session recordings
- Unlimited websites and people

What to think about:

- It can't show the past of a button you didn't label. This is the real thing you give up from Heap.
- At your limit, new events wait until next month.

Overall, it's a fair deal for teams who can name what they want to know.

#### OpenPanel pricing

- **5,000 events:** $2.50 a month
- **100,000 events:** $20 a month
- **500,000 events:** $50 a month

See [OpenPanel's pricing](https://openpanel.dev/pricing).

### 8. Userpilot

**Best for:** Changing the welcome steps without a developer
**Pricing:** From $299 a month, billed yearly
**Website:** [userpilot.com](https://userpilot.com/)

![Userpilot's product analytics page](images/userpilot-analytics.webp)

Some teams bought Heap to fix onboarding and found that knowing and fixing were two different projects. Userpilot joins them. You see where new people stop, build a checklist or a tip by clicking, and watch the number again.

What you get with Userpilot:

- Tours, checklists and surveys (Starter)
- Trends and user profiles (Starter)
- Automatic capture, funnels and retention (Growth)
- 5,000 recordings a month (Growth)

What to think about:

- Capture, which is why you chose Heap, needs the $849 plan.
- Starter covers 2,000 active users a month.

Overall, it pays for itself when better onboarding is worth real money to you, and not before.

#### Userpilot pricing

- **Starter:** $299 a month
- **Growth:** from $849 a month
- **Enterprise:** custom

These are billed yearly. See [Userpilot's pricing](https://userpilot.com/pricing/).

### 9. PulseARR

**Best for:** SaaS founders who used Heap to judge their marketing
**Pricing:** From $9 a month, with a free start
**Website:** [pulsearr.com](https://pulsearr.com/)

![PulseARR's revenue page](images/pulsearr-revenue.webp)

This is our tool, and it isn't a Heap replacement. There's no autocapture, no funnels and no recordings. It's here for one kind of reader: the founder who installed Heap, connected nothing else, and hoped to learn which marketing brings customers.

PulseARR reads your Stripe account and shows new monthly revenue for every source and campaign. You see the channels that bring subscribers, and the ones whose subscribers leave.

What you get with PulseARR:

- Revenue beside each source, campaign and first page (every plan)
- Churn and retention by channel (every plan)
- A list of visitors with the path each one took (every plan)
- Up to 20 websites (Analytics)

What to think about:

- You need to bill through Stripe.
- For product questions, pair it with a free plan from tools 1 to 3.

Overall, skip it if you're here for clicks. Look closer if you're here for customers.

#### PulseARR pricing

The first 2,500 events are free. Then it's $9 a month for 10,000 events and $19 for 100,000. During the private beta it's free. See [the price list](https://pulsearr.com/pricing/).

## Which one should you choose?

- **You loved naming things later:** PostHog, or Pendo at a larger company.
- **You drowned in captured clicks:** Mixpanel, with 10 events chosen by hand.
- **You want more free room:** Amplitude for events, Fullstory for sessions.
- **You only used it on the website:** Contentsquare, or [a simpler website tool](#best-website-analytics-tools).
- **You want funnels above all:** our list of [funnel analysis tools](#best-funnel-analysis-tools) compares them on that alone.

Before you cancel, open Heap and list the events your team has named. That list is worth more than the data. It's the set of things you decided were important, and you can recreate it in the new tool in a day.

## FAQs

### Is Heap still available?

Yes. Heap is still sold under its own name as part of the Contentsquare group, and it still has a free plan for 10,000 sessions a month.

### Did Contentsquare buy Heap?

Heap's website says it has joined forces with Contentsquare and is part of its group. Hotjar belongs to the same family, and its plans are now sold under the Contentsquare name.

### How much does Heap cost?

Only the free plan has a public price. Heap gives an estimate for Growth after you install the free snippet, and Pro and Premier are by quote.

### Which Heap alternative has the best autocapture?

PostHog is the nearest for small teams, because it captures from the start and lets you build named actions from what's there. Pendo works in a similar way at larger companies.

Here's a small test you can do this week. Put PostHog or Mixpanel on one page of your app, next to Heap, and answer a single question in both. If the new one gives you the same answer with less effort, you've found your replacement.
