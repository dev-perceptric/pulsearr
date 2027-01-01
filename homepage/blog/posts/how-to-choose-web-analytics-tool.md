---
title: How to Choose a Web Analytics Tool: 9 Questions to Ask
description: Nine questions that narrow dozens of web analytics tools to two or three, with what each answer rules out, a scorecard and a one-week trial plan.
publish: 2027-01-22T08:33:00-05:00
---

There are dozens of web analytics tools, and nearly all of them will count your visitors perfectly well. So comparing feature lists rarely settles anything. What settles it is being clear about your own situation, because most tools rule themselves out once you are.

Here are nine questions, in the order we'd ask them. Each one comes with what your answer rules out. By the end you should have two or three names left, and a one-week plan for picking between them.

We make one of these tools, PulseARR, so we have a favorite. We'll mention it where it fits and say where it doesn't. The questions work whichever tool you end up with. Product facts below come from each company's website, and were last checked between December 29, 2026 and January 1, 2027.

## 1. What decision will this help you make?

Finish this sentence before you look at anything: "Once a month, I'll open this and decide whether to ___."

| If the blank is | You need |
|---|---|
| write more of this or that | Simple traffic reports |
| spend more on this ad or that one | Campaign tracking, and a link to your ad accounts |
| do more of this or that marketing | Traffic joined with revenue |
| change this screen in the product | Product analytics |
| fix this page | Heatmaps or session recordings |

If you can't fill the blank, choose a free, simple tool and come back in three months. You'll know by then.

**What it rules out:** anything built for a different blank. A beautiful heatmap won't tell you where to spend your budget.

## 2. Do you need to see revenue?

For a blog or a brochure site, visits are enough. If you sell something, it's worth seeing money next to your sources, because the busiest source often isn't the one that pays.

If the answer is yes, ask a second question right away: **how do you take payments?** Some tools read your payment provider directly, and others need a developer to send each sale as an event. PulseARR reads Stripe only. DataFast also connects LemonSqueezy, Polar and Shopify. Swetrix reads Stripe and Paddle. Google Analytics, Plausible and most others expect you to send the sales yourself.

**What it rules out:** any revenue tool that doesn't support your payment provider. That one fact can shorten the list by half.

## 3. Does it have to work without cookies?

Some tools avoid cookies altogether. You get simpler privacy paperwork, and you lose some memory: most can't tell that today's buyer is last month's reader.

Others use first-party cookies, meaning small files from your own website. They recognize people who come back, and in the EU and UK you'll usually need to ask visitors first.

Neither is better for everyone. A content site with quick visits loses little by going without. A SaaS whose customers take three weeks to decide loses the beginning of most stories. PulseARR is in the cookie group. Plausible, Fathom and Simple Analytics are in the other.

**What it rules out:** half the market, whichever way you answer. A lawyer can tell you what the rules mean for your visitors.

## 4. Who will open it?

Picture the person who'll use it on a Tuesday. If it's you and one colleague, both busy, you want a single page that explains itself. If there's an analyst who loves building reports, you'd be wasting their talent on that.

Here's a quick test: open the tool's live demo and try to answer "which source brought the most visitors last month, and was that more than the month before?" If it takes you more than a minute, imagine your colleague trying.

**What it rules out:** powerful tools that nobody on your team would enjoy. An unused tool is expensive at any price.

## 5. How much traffic will you have in a year?

Almost every tool charges by volume. What differs is the unit, and it changes the bill more than the price does:

- **Page views** count each page someone opens.
- **Events** count page views plus clicks, goals and anything else you send.
- **Visitors** count people.

Say you have 20,000 visitors a month who open three pages each. That's 60,000 page views. If you also track two clicks per visitor, it's 100,000 events. The same website falls into three different price brackets.

So work out your own numbers first, double them for growth, and look at that price instead of the one on the homepage.

**What it rules out:** tools with a friendly first price and a steep second one.

## 6. How many websites and people?

Some plans cover one website and one person, and charge for more. Others include dozens.

For example, Fathom's first plan includes 50 websites for $15 a month. DataFast's Starter plan covers one website and one team member, and its Growth plan covers 30 of each. PulseARR's paid plan includes up to 20 websites and your whole team. If you look after client sites or several small products, this question may matter more than any feature. We go deeper in [tracking several websites](#track-multiple-websites).

**What it rules out:** per-seat plans if you have a team, and single-site plans if you have side projects.

## 7. How long does it keep your data?

You'll want to compare this January with last January at some point. Free plans often can't do that. On Simple Analytics' free plan you see 30 days, and Umami's free plan keeps six months.

Ask too about what happens when you leave. Can you export everything, and in what format?

**What it rules out:** free plans with short memories, if your business is seasonal.

## 8. Where does the data live, and who can see it?

For many small sites, this takes a minute to answer. For others it decides everything. If you work with hospitals, schools or governments, you may need your data in a certain country or on your own server.

Matomo, Umami, Plausible and Swetrix can be self-hosted, which means you run them on your own server. That gives you control, and it makes you the person who does the updates. PulseARR can't be self-hosted.

**What it rules out:** hosted-only tools, when you have strict requirements. Self-hosted ones, when nobody wants to be woken by a server.

## 9. What will it slow down or break?

Every script costs your visitors something. Look at its size and ask whether the page waits for it. A few kilobytes that load in the background won't be noticed. A heavier script that records the whole session might, especially on older phones.

Also check that it works with how your site is built. If your website is a single-page app, where the address changes without a full reload, make sure the tool counts those page changes.

**What it rules out:** heavy tools on pages where speed is money.

## Put your answers on one scorecard

Give each question a weight from 0 to 3 for how much it matters to you, then score each finalist from 0 to 3 on how well it does. Multiply and add up.

Here's how it looked for a made-up two-person SaaS with one website:

| Question | Weight | Tool A | Tool B |
|---|---|---|---|
| Helps our decision | 3 | 3 | 1 |
| Shows revenue from our payment tool | 3 | 3 | 1 |
| Cookie-free | 1 | 0 | 3 |
| Easy for both of us | 2 | 2 | 3 |
| Price at double our traffic | 2 | 2 | 2 |
| Websites and people | 1 | 3 | 2 |
| Keeps a year of data | 1 | 3 | 3 |
| Data location | 0 | 1 | 3 |
| Light on the page | 1 | 3 | 3 |
| **Total** | | **35** | **27** |

The total matters less than the conversation it starts. If your favorite loses and you feel disappointed, you've learned that a weight was wrong.

## Which tools fit which answers

| Your answers sound like | Look at |
|---|---|
| "I only want to know if people read my site" | Plausible, Fathom, Umami |
| "It has to be free, and we advertise on Google" | Google Analytics |
| "We sell subscriptions through Stripe" | PulseARR, DataFast |
| "We take payments in several places" | DataFast |
| "We need to see what users do in the app" | PostHog, Mixpanel |
| "It has to run on our own server" | Matomo, Umami |
| "We want to watch where people get stuck" | Microsoft Clarity |

You can read about each of them, with prices, in our guide to [website analytics tools](#best-website-analytics-tools). If you already use Google Analytics and would like to leave, start with [Google Analytics alternatives](#best-google-analytics-alternatives).

## A one-week trial that tells you something

Install your two finalists at the same time. Two scripts for a week won't hurt, and you'll be comparing the same visitors.

- **Day 1:** add both, and visit your own site through a tagged link to see whether each one catches it.
- **Days 2 to 6:** use them as you normally would. Note which one you open without being reminded.
- **Day 7:** ask each one your question from the top of this page. Time yourself.

The totals will differ, and that's normal, because each tool filters bots and counts people in its own way. Check whether they agree on your top three sources. If they do, go with the one you enjoyed using.

## FAQs

### What is the best web analytics tool for a small business?

If you want free and don't mind learning it, Google Analytics. If you want something you can read in a minute, Plausible or Fathom. If you sell subscriptions and want to know which marketing pays, a tool that reads your payments.

### Can I use two analytics tools at once?

Yes, and many companies do. A common pair is one for traffic or ads and one for revenue or product use. Keep it to two, so that people know where to look for what.

### How hard is it to switch later?

Changing the script is easy. Taking your history with you is the hard part, since most tools can't import another's data. Keep an export of the old numbers, and run both for a month so you can compare.

### Should I pay for analytics when free tools exist?

Pay when it saves you time or answers a question the free one can't. If the free tool helps you make your monthly decision, you already have what you need.

## Answer the first one now

Take a minute and write down how you'd finish the sentence from question 1. It's the most useful thing on this page, and it'll keep you calm when a sales page shows you forty charts.

If your answer was about which marketing brings paying customers, the [PulseARR demo](https://app.pulsearr.com/demo) is open to try, and it takes no account to look around.
