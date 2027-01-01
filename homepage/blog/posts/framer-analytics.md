---
title: 7 Best Analytics Tools for Framer in 2027
description: Framer's own analytics is free and good. See what it leaves out, and compare 7 tools for revenue, recordings and history, with prices and limits.
publish: 2027-02-03T08:35:00-05:00
---

If your site is built with Framer, you already have analytics. Publish the site, open **Analytics** from the menu at the top left, and there are your visitors, pages, sources and countries, with no script and nothing to set up.

So you may not need any of the other tools here, and that's a fine outcome. You'd add one when you hit something Framer's version can't do: following a visitor to a payment, watching recordings, or keeping more than a few months of history. We'll show you where those lines are.

PulseARR, our product, is second on this list because of the payment part. You'll see where the others beat it. We checked prices and features on January 1, 2027, on each company's own site.

## What does Framer's analytics leave out?

| You'd like to know | Framer's built-in analytics |
|---|---|
| Visitors, page views, bounce rate, time on site | Yes |
| Which UTM campaigns people came from | Yes |
| Clicks on a button or form | Yes, once you give it a tracking ID |
| A funnel or an A/B test | With the paid Convert add-on |
| Traffic from last year | It depends on your plan, as Basic shows 30 days and Pro shows 90 |
| Who paid, and how much | No |
| A recording of a visit | No |

The history row surprises people. If you launch in January and want to compare with the following January, a 30-day view won't help. You can export your numbers as a CSV file each month and keep them in a folder. That's free and takes a minute.

The "who paid" row is the other common reason. Framer's own example of an AI answer says it plainly: its numbers ["track CTA clicks, not purchases"](https://www.framer.com/analytics). A CTA is a call to action, usually a button.

### How to add another tool

Open **Site Settings**, go to the custom code section, and add a script to the start or end of the head for all pages. Choose to run it once, then publish. Framer [doesn't run custom code in the preview](https://www.framer.com/academy/lessons/custom-code), so you have to look at your live site to see whether it works.

## 7 best analytics tools for Framer in 2027

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Framer Analytics | The basics with no setup | Included | $15 a month for the Basic site plan, $10 billed yearly |
| PulseARR | SaaS landing pages with Stripe | 2,500 events, no time limit | $9 |
| DataFast | Founders who sell on several payment tools | 14-day trial | $9 |
| Umami | Long history and lots of reports for free | 100,000 events a month | $20 |
| Microsoft Clarity | Recordings of real visits | Free | No paid plan |
| Simple Analytics | Collecting as little as possible | 5 websites, 30 days of history | $20 |
| PostHog | A Framer site plus an app | 1 million events a month | Pay for what you use |

### 1. Framer Analytics

**Best for:** Anyone who wants the basics and no setup
**Pricing:** Included with your site
**Website:** [framer.com/analytics](https://www.framer.com/analytics)

![The Framer Analytics page](images/framer-analytics.webp)

Start here, since it's already running. The dashboard is clean, it doesn't use cookies, and you can click a country or a page to filter everything else by it. There's an AI agent you can ask things like "how did the pricing page do this month?"

You can also track particular buttons and forms. Select one, give it a tracking ID, and it'll be counted under that name.

Here are Framer Analytics' main features:

- Visitors, page views, bounce rate and session length
- Sources, UTM campaigns, countries and devices
- Clicks and form submissions for elements you choose
- CSV export and questions in plain English
- Funnels and A/B tests (Convert add-on)

Things to weigh up:

- History is 30 days on Basic and 90 on Pro. Enterprise has no limit.
- The [tracked clicks and forms list](https://www.framer.com/help/articles/how-to-track-links-and-forms-in-framer/) shows your top 20.
- It stops at your website, so sales are out of view.

Overall, give it a month before adding anything. You may find it's plenty.

#### Framer pricing

- **Basic:** $10 a month billed yearly, or $15 monthly
- **Pro:** $30 a month billed yearly, or $45 monthly
- **Convert add-on:** $50 for 500,000 events, on Pro and above

See [Framer's pricing](https://www.framer.com/pricing).

### 2. PulseARR

**Best for:** A SaaS with a Framer landing page and Stripe subscriptions
**Pricing:** Free for your first 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![The Overview in PulseARR's demo](images/pulsearr-overview.webp)

Picture a launch week. Framer tells you 3,000 people came and 240 pressed "Start free trial". Three weeks later, 11 of them pay you. Which ones? Were they from Product Hunt, from X, or from a newsletter you nearly didn't send?

That's the part we built. PulseARR connects to Stripe with read-only access and matches each paying customer to the first visit they made. Then each source shows its new MRR, which is the monthly subscription money it brought in.

Here are PulseARR's main features, on every plan:

- New customers and new MRR by source, campaign and first page
- A path for each customer, from first page to first payment
- A view of which channels' customers stay
- An MCP server, so you can ask Claude or ChatGPT about your numbers

Things to weigh up:

- It only reads Stripe.
- There are no funnels, so keep Framer's or use PostHog for those.
- It uses first-party cookies. The script can wait until a visitor agrees.
- If your app is on a subdomain, such as `app.yoursite.com`, add the script there too, so a visitor stays the same person.

Overall, it earns its place once you have paying customers. Before the first few, Framer's own numbers will do.

#### PulseARR pricing

- **Free:** your first 2,500 events, on one website
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000

It's free for everyone during the private beta. See [our pricing](https://pulsearr.com/pricing/).

### 3. DataFast

**Best for:** Indie founders who sell through more than Stripe
**Pricing:** From $9 a month, with a 14-day free trial
**Website:** [datafa.st](https://datafa.st/)

![The DataFast website](images/datafast.webp)

DataFast and Framer share a crowd: people who make a product alone and launch it in public. It connects visitors to payments from Stripe, Lemon Squeezy, Polar and Shopify, and it shows mentions of you on social media alongside your traffic on its bigger plan.

There's [a short Framer guide](https://datafa.st/docs/framer), and you can be up and running in a few minutes.

Here are DataFast's main features:

- Revenue and conversion rate by source (Starter)
- Funnels, goals and journeys (Starter)
- API, command line tool and MCP (Starter)
- Session replay and X post attribution (Growth)

Things to weigh up:

- One website and one team member on Starter.
- There's no permanent free plan after the trial.
- The screen is packed. Some people love that, and others would like a calmer view.

Overall, compare it with PulseARR on two points: which payment tool you use, and whether you'd like recordings. We've done that in [PulseARR vs DataFast](#pulsearr-vs-datafast).

#### DataFast pricing

- **Starter:** $9 a month for 10,000 events
- **Growth:** $19 a month for 10,000 events

Both grow with your traffic, and yearly plans get two months free. See [DataFast's pricing](https://datafa.st/#pricing).

### 4. Umami

**Best for:** Keeping history without paying
**Pricing:** Free plan, then $20 a month
**Website:** [umami.is](https://umami.is/)

![Umami's overview screen](images/umami.webp)

Umami is the natural next step if Framer's 30 or 90 days feels short. The free plan keeps 6 months, includes funnels and goals, and allows 100,000 events a month. For most Framer sites that's a lot of room.

It doesn't use cookies, and it's open source. That means the code is public, and you could run it on your own server if you have the skills.

Here are Umami's main features:

- Traffic, funnels, goals and user journeys (Hobby)
- A report for visits from AI assistants (Hobby)
- 20 websites and 2 years of history (Pro)
- Session replay and heatmaps (Business)

Things to weigh up:

- The free plan is for one website.
- There's a big step from free to $20, with nothing in between.
- You'd have to send it revenue yourself.

Overall, it's the most generous free plan here for a single site that's still growing.

#### Umami pricing

- **Hobby:** free for 100,000 events a month
- **Pro:** $20 a month for 1 million events
- **Business:** $200 a month for 10 million events

See [Umami's pricing](https://umami.is/pricing).

### 5. Microsoft Clarity

**Best for:** Finding out why people leave your landing page
**Pricing:** Free
**Website:** [clarity.microsoft.com](https://clarity.microsoft.com/)

![The Clarity homepage with a sample dashboard](images/clarity.webp)

Framer makes it easy to add motion, big type and long scrolling sections. Clarity shows you how those work on a real person's three-year-old phone. You can watch a recording and see whether anyone waits for your beautiful intro to finish.

Look at ten recordings from phone visitors and write down every pause. That's an hour well spent, and it costs nothing.

Here are Clarity's main features:

- Recordings of visits, with sensitive text hidden
- Heatmaps for clicks and scrolling, on phone and desktop
- Filters for frustrated clicks and quick exits
- An AI chat for asking about your data

Things to weigh up:

- Heavy animations can look odd in a recording. The visitor saw them properly.
- Recordings are kept for about 30 days in most cases.
- You'd want to mention it in your privacy policy, and maybe ask for consent.

Overall, add it when your traffic is fine and your sign-ups aren't.

#### Microsoft Clarity pricing

Free, with no traffic limit. Start at [clarity.microsoft.com](https://clarity.microsoft.com/).

### 6. Simple Analytics

**Best for:** People who'd like to collect nearly nothing
**Pricing:** Free plan, then $20 a month
**Website:** [simpleanalytics.com](https://www.simpleanalytics.com/)

![Simple Analytics' own public statistics](images/simple-analytics.webp)

Framer's analytics is already cookieless, so why add this? Two reasons. You get a public page you can share with anyone, and it covers several sites in one place, whether or not they're made in Framer.

It's strict about privacy. It doesn't try to recognize a visitor at all, so it counts visits and not people. If you care about that more than about detail, you'll feel at home.

Here are Simple Analytics' main features:

- A one-page dashboard for up to 5 sites (Free)
- Events and goals (Simple)
- 3 years of history (Simple)
- An AI assistant for questions about your traffic

Things to weigh up:

- The free plan shows 30 days, the same as Framer Basic, so it won't fix the history problem.
- It can't connect a visit to a later sale.
- Each extra teammate is $20 a month.

Overall, it suits people with a handful of small sites and a strong view on privacy.

#### Simple Analytics pricing

- **Free:** 5 sites, 30 days of history
- **Simple:** $20 a month for 100,000 pageviews

See [Simple Analytics' pricing](https://www.simpleanalytics.com/pricing).

### 7. PostHog

**Best for:** Teams with a Framer website and a real product behind it
**Pricing:** Free for 1 million events a month, then by usage
**Website:** [posthog.com](https://posthog.com/)

![Session replay in PostHog](images/posthog-replay.webp)

Your Framer site is the front door. If the building behind it is a web app, PostHog can watch both. You'd see a person arrive, sign up, try a feature and get stuck, all under one profile.

It does a great deal more than website analytics: recordings, experiments, surveys and switches for turning features on and off. There's [a Framer guide](https://posthog.com/docs/libraries/framer) for the website half, and a developer would handle the app half.

Here are PostHog's main features:

- Product and web analytics, free for 1 million events a month
- 5,000 recordings a month for free
- Funnels, retention and A/B tests
- Unlimited team members on the free plan

Things to weigh up:

- It's made for engineers, and it can feel like a lot for one landing page.
- The bill depends on use, so set a limit on day one.

Overall, skip it for a simple site, and consider it seriously once you have a product to improve.

#### PostHog pricing

- **Free:** 1 million events and 5,000 recordings every month
- **After that:** you pay for each extra event and recording

See [PostHog's pricing](https://posthog.com/pricing), or our guide to [what PostHog costs](#posthog-pricing).

## Three setups that work well

**A portfolio or a studio site.** Framer Analytics, and a monthly CSV export. You're done.

**A waitlist or a launch.** Framer Analytics with tracking IDs on your buttons, plus Clarity for the first two weeks. Recordings are most useful when a page is new and you can still change everything.

**A SaaS with paying customers.** Framer Analytics for quick checks, and PulseARR or DataFast for revenue. Add PostHog when you want to study what people do inside the app.

Here's a small habit for any of them. On the first of each month, write down visitors, sign-ups and new customers in one row of a spreadsheet. In a year you'll have a history that no plan limit can take away.

## FAQs

### Is Framer Analytics free?

It comes with your Framer site and there's no separate fee. What changes with your plan is how far back you can look. Funnels and A/B tests cost extra.

### Is Framer Analytics accurate?

It's as good as similar cookieless tools. Without cookies, a person who visits on Monday and again on Friday may be counted twice. Use it for trends, and expect other tools to show slightly different totals.

### Can I use Google Analytics with Framer?

Yes, you can add it like any other script. It's sensible if you run Google Ads. Otherwise, you'd be adding a harder tool, and maybe a cookie banner, to get numbers Framer already gives you.

### Why isn't my script working in Framer?

You're probably looking at the preview. Publish, then open the site on its own domain in a private window. If it's still silent, check that the script is set for all pages and that no ad blocker is running.

### How can I see which Framer page brings customers?

You need a tool that connects visits to payments and remembers the first page. We go through the options in [what revenue attribution is](#what-is-revenue-attribution).

## Look at what you have first

Open Framer's Analytics tab now and try to answer one question you care about. If you can, you've saved yourself a subscription. If the question was "who pays?", [PulseARR's demo](https://app.pulsearr.com/demo) is a click away and needs no sign-up. We hope your launch goes beautifully.
