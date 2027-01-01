---
title: 7 Best Analytics Tools for Webflow in 2027
description: Compare 7 Webflow analytics tools, from Webflow's own add-on to free and revenue-focused picks, with real prices and which plan each one needs.
publish: 2027-01-30T18:08:00-05:00
---

Webflow doesn't count your visitors for you unless you pay for its Analyze add-on, which starts at $9 a month. The good news is that you can connect something else for free, and for many sites that's all you need.

There's one detail to check before you choose. Most tools work by adding a small script to your site, and Webflow only allows custom code on paid plans. Google Analytics gets around this, because Webflow has a setting just for it. So the plan you're on decides part of this for you, and we've noted it for every tool below.

We compared seven options. PulseARR, in second place, is our own product, so read that entry with the usual pinch of salt. Prices and features come from each company's website and were checked on January 1, 2027.

## Start with the question you have

People say "analytics" and mean very different things. Find your question here, and you can skip half of this page:

| Your question | Look at |
|---|---|
| How many people came, and from where? | Plausible, Fathom or Google Analytics |
| Where do people click and scroll on my pages? | Webflow Analyze or Microsoft Clarity |
| Did visitors turn into paying subscribers? | PulseARR or DataFast |
| How are my Google ads doing? | Google Analytics |
| I'd rather not leave Webflow at all | Webflow Analyze |

### What do you need on the Webflow side?

- **Custom code** needs a paid Site plan or a paid Workspace. You'd open **Site settings > Custom code**, paste the script in the head section, save, and publish. Webflow explains it in [its guide to custom code](https://help.webflow.com/hc/en-us/articles/33961357265299-Custom-code-in-head-and-body-tags).
- **Google Analytics** has [its own field in Site settings](https://webflow.com/integrations/google-analytics), and Webflow says no paid plan is required.
- **Clarity** has an app in the Webflow marketplace, so you can connect it without pasting anything.

After any change, publish the site again. Until you do, nothing is counted, and this is the most common reason a new tool looks broken.

## 7 best analytics tools for Webflow in 2027

Paid plans are monthly prices with monthly billing unless we say otherwise.

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Webflow Analyze | Click data inside Webflow | No | $12, or $9 billed yearly |
| PulseARR | SaaS sites that sell through Stripe | 2,500 events, no time limit | $9 |
| Google Analytics | Google Ads and depth, at no cost | Free | No paid plan needed |
| Microsoft Clarity | Recordings and heatmaps | Free | No paid plan |
| Plausible | A simple traffic page | 30-day trial | $9 |
| DataFast | Revenue from several payment tools | 14-day trial | $9 |
| Fathom | Freelancers with many client sites | 7-day trial | $15 |

### 1. Webflow Analyze

**Best for:** Seeing clicks and scrolls without leaving Webflow
**Pricing:** From $9 a month, billed yearly
**Website:** [webflow.com/feature/analyze](https://webflow.com/feature/analyze)

![The Webflow Analyze page](images/webflow-analyze.webp)

Analyze is Webflow's own add-on. You turn it on, and it starts collecting page views, sessions and clicks without a script or any tagging. The results show up where you already work, with a clickmap drawn over the page you designed.

That closeness is the reason to pay for it. You see that nobody presses a button, and you can move the button a minute later in the same window.

Here are Webflow Analyze's main features:

- Visitors, sessions, top pages and sources, collected automatically
- Clickmaps and scrollmaps for each page
- A view of how much traffic AI assistants send
- Access for AI agents, so you can ask questions about your traffic
- AI visibility reports, which track mentions in AI answers (Enterprise)

Things to weigh up:

- The $9 tier covers 2,000 sessions a month. That's around 65 a day, which a growing site passes quickly.
- We found no mention of payments or revenue, so it shows who clicked "Subscribe" and can't tell you who paid.

Overall, it's a pleasant choice for designers who want answers next to their canvas.

#### Webflow Analyze pricing

- **2,000 sessions a month:** $12, or $9 billed yearly
- **5,000 sessions a month:** $25, or $19 billed yearly

If you go over for two months in a row, you're moved up a tier, with notice first. Those tiers come from [Webflow's own announcement](https://webflow.com/updates/analyze-optimize-new-pricing-tiers-and-usage-updates), and current add-on prices are on its [pricing page](https://webflow.com/pricing). You'll need a site plan as well.

### 2. PulseARR

**Best for:** SaaS companies with a Webflow marketing site and Stripe billing
**Pricing:** Free for your first 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![PulseARR's first pages and channels, in the live demo](images/pulsearr-channels.webp)

Lots of software companies build their marketing site in Webflow and keep the app somewhere else. The trouble is that the visit happens in one place and the payment in the other. PulseARR is made for that gap. The script goes on your Webflow pages, Stripe is connected with read-only access, and each paying customer is matched to their first visit.

So you can see which Webflow page brought the customers who pay you. The answer is often a comparison page or an old article, and seldom the homepage you polished for weeks.

Here are PulseARR's main features, on every plan:

- New MRR (monthly recurring revenue) beside each channel, campaign and first page
- Customers still paying after 1, 3, 6 and 12 months, by channel
- 17 subscription metrics and a weekly email
- A step-by-step install guide for Webflow

Things to weigh up:

- It needs custom code, so the free Webflow plan won't do.
- It counts visits on your own domain. The `webflow.io` preview address isn't included.
- There are no heatmaps or recordings. Clarity covers those nicely.
- It's in private beta, so you may have a short wait, and it's free while that lasts.

Overall, it's for Webflow sites whose job is to win subscribers. A portfolio or a local business site would get more from Plausible.

#### PulseARR pricing

- **Free:** 2,500 events in total, one website
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000, $29 for 200,000

Paying for a year takes off 20%. See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 3. Google Analytics

**Best for:** Advertisers, and anyone on a free Webflow plan
**Pricing:** Free
**Website:** [marketingplatform.google.com](https://marketingplatform.google.com/about/analytics/)

![Google Analytics, on its product page](images/google-analytics.webp)

Google Analytics is the easiest of the outside tools to connect. Copy your measurement ID, a short code that begins with G, paste it into Webflow's site settings, and publish. Webflow also has an app that shows a few Google numbers inside the Designer.

Learning to use it takes longer than installing it. Simple questions can need several clicks, and the names of things aren't always clear. If you stick to one or two reports, it gets friendlier.

Here are Google Analytics' main features:

- Traffic by channel, page, country and device
- A close link with Google Ads and Search Console
- Key events, for marking a form or sign-up as important
- Funnels and detailed explorations

Things to weigh up:

- It uses cookies, so visitors in many countries need to be asked first. Those who say no are mostly missing.
- Webflow forms don't always show up as you'd expect. Sending people to a thank-you page and counting that page is a dependable fix.

Overall, if you spend money on Google Ads, connect it even if you read something else day to day.

#### Google Analytics pricing

- **Standard:** free
- **Analytics 360:** for very large companies, through sales

More on the cost in [is Google Analytics free?](#is-google-analytics-free)

### 4. Microsoft Clarity

**Best for:** Watching how people use a page you designed
**Pricing:** Free
**Website:** [clarity.microsoft.com](https://clarity.microsoft.com/)

![Heatmaps in Microsoft Clarity](images/clarity-heatmaps.webp)

If you'd like clickmaps and don't want to pay for Analyze, this is the one to try first. Clarity records visits and plays them back, and it draws heatmaps of clicks and scrolling. It costs nothing at any size.

It's a humbling tool, in a good way. You'll see someone tap a picture four times because it looked like a button. No chart would have told you that.

Here are Clarity's main features:

- Session recordings and heatmaps
- Alerts for "rage clicks", which are quick, annoyed taps on the same spot
- AI summaries of recordings
- A [Webflow app for installing it](https://learn.microsoft.com/en-us/clarity/third-party-integrations/webflow-integration) and opening it from the Designer

Things to weigh up:

- Recordings are normally kept for about a month, so it isn't a place for long-term history.
- It tells you how people behave, and it's weaker on where they came from.
- Check what it needs in terms of consent where your visitors live.

Overall, it pairs well with everything else here. One traffic tool plus Clarity is a strong setup for very little money.

#### Microsoft Clarity pricing

There's one plan, and it's free. You can sign up on [the Clarity website](https://clarity.microsoft.com/).

### 5. Plausible

**Best for:** A traffic report you can read over coffee
**Pricing:** From $9 a month, with a 30-day trial
**Website:** [plausible.io](https://plausible.io/)

![A Plausible dashboard](images/plausible.webp)

Plausible puts visitors, sources, pages and countries on one page. That's nearly the whole product, and it's why people like it. You can hand a client the link and they'll understand it without a lesson.

It doesn't use cookies, which can make the cookie banner question simpler. And it has [a Webflow guide](https://plausible.io/docs/webflow-integration) that covers forms too: create a thank-you page, send people there after they submit, and count that page as a goal.

Here are Plausible's main features:

- One-page dashboard with goals (Starter)
- Campaigns from UTM tags (Starter)
- Shared links and team members (Growth)
- Funnels and revenue from goals (Business)

Things to weigh up:

- The $9 plan covers one website.
- Since there are no cookies, a visitor who returns next week is counted as new. Following someone from first visit to a later purchase isn't what it's for.

Overall, it's a lovely fit for blogs, agencies and small companies who'd like fewer numbers, not more.

#### Plausible pricing

For 10,000 pageviews a month:

- **Starter:** $9, one site
- **Growth:** $14, up to 3 sites
- **Business:** $19, up to 10 sites

See [Plausible's pricing](https://plausible.io/#pricing), or our closer look at [what Plausible costs](#plausible-pricing).

### 6. DataFast

**Best for:** Small online businesses that use more than Stripe
**Pricing:** From $9 a month, with a 14-day trial
**Website:** [datafa.st](https://datafa.st/)

![DataFast's homepage](images/datafast.webp)

DataFast asks the same question as PulseARR: which visitors pay? It answers it for more payment tools. Besides Stripe, it connects to Lemon Squeezy, Polar and Shopify, and has guides for others such as Paddle.

It also has a few things ours doesn't, including funnels and, on the higher plan, session recordings. So if you sell digital products from a Webflow site through Lemon Squeezy, this is the better of the two for you.

Here are DataFast's main features:

- Revenue by source, page and country (Starter)
- Funnels, goals and visitor journeys (Starter)
- Up to 30 websites and 30 team members (Growth)
- Session replay and social mentions (Growth)

Things to weigh up:

- Starter is for one website and one person.
- Its normal script uses cookies. There's a cookieless version, which DataFast says is less accurate for revenue.

Overall, it's a strong pick for solo founders who like to see money and visitors on one busy, lively screen.

#### DataFast pricing

- **Starter:** $9 a month for 10,000 events, $19 for 100,000
- **Growth:** $19 a month for 10,000 events, $39 for 100,000

A year costs the same as ten months. See [DataFast's pricing](https://datafa.st/#pricing).

### 7. Fathom

**Best for:** Freelancers and agencies with a lot of Webflow sites
**Pricing:** From $15 a month, with a 7-day trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's demo dashboard](images/fathom.webp)

If you build Webflow sites for clients, the maths here is friendly. One $15 plan covers up to 50 sites, as long as they share fewer than 100,000 pageviews a month. With ten small clients, that's $1.50 each.

The dashboard is as calm as Plausible's, and there are no analytics cookies. Every feature is on every plan, so the only thing you ever choose is a traffic level.

Here are Fathom's main features:

- Visitors, pages, sources and countries on one screen
- Events with a money value attached
- Email reports you can send to clients
- Unlimited team members, and [a guide for Webflow](https://usefathom.com/docs/integrations/webflow)

Things to weigh up:

- You need a card to begin the trial.
- For a single small site, you'd be paying for room you don't use.

Overall, it gets better value with every site you add.

#### Fathom pricing

- **100,000 pageviews:** $15 a month
- **200,000 pageviews:** $25 a month

Paying yearly gives you two months free. See [Fathom's pricing](https://usefathom.com/pricing).

## Should you pay for Webflow Analyze?

Here's a quick way to decide. Say your site gets 4,000 sessions a month.

| Setup | Cost a month | What you'd have |
|---|---|---|
| Google Analytics + Clarity | $0 | Traffic, recordings, heatmaps |
| Plausible + Clarity | $9 | The same, with an easier traffic report |
| Webflow Analyze (5,000 sessions) | $19 to $25 | Traffic and clickmaps inside Webflow |
| PulseARR + Clarity | $9 or more | Traffic, subscription revenue, recordings, heatmaps |

On features alone, the free pair is hard to beat. What you'd pay Analyze for is convenience: one login, nothing to install, and data beside your design. If you work in Webflow every day, that could be worth $19. If you open it once a month to fix a typo, it probably isn't.

## FAQs

### Does Webflow have built-in analytics?

It has Analyze, a paid add-on. Normal site plans don't come with a visitor report of their own, so you'd either add Analyze or connect another tool.

### Can I add analytics on Webflow's free plan?

Google Analytics works through its own setting without a paid plan. Anything that needs custom code has to wait until you upgrade your site or workspace.

### Where do I paste an analytics script in Webflow?

Open **Site settings**, then **Custom code**, and use the head code box. Save, and publish to your own domain. Then visit your site in a private window and look for yourself in the live report.

### Will an analytics script slow my Webflow site down?

The light ones are only a few kilobytes, so visitors won't notice. Tools that record sessions do more work. If speed matters a lot to you, run a test before and after adding one.

### Do I need more than one tool?

Two is a comfortable number: one for where people came from, and one for what they did on the page. With three or more, you'll spend time wondering why the numbers differ.

## Pick one and publish

Choose the row in the first table that matches your question, add that tool, and give it two weeks before you look for anything clever. If subscriptions pay your bills, [explore PulseARR's demo](https://app.pulsearr.com/demo) and picture your own Webflow pages in the First pages list. Have fun building.
