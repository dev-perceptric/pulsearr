---
title: How to Read a Website Traffic Sources Report
description: Learn what each traffic source means, from organic search to direct and AI assistants, how to read the report without being misled, and what to do next.
publish: 2027-03-10T07:57:00-05:00
---

A traffic sources report answers one question: where was this person just before they arrived on your website? Each row is a place, such as Google, LinkedIn or a newsletter, and the numbers beside it tell you how many people came from there and what they did.

The trick to reading it well is to look past the first column of numbers. The biggest source is often not the best one. By the end of this page you'll be able to say what each row means, which ones to trust and what to do about them.

## How a tool knows where someone came from

There are only three clues, and every analytics tool works with the same ones.

1. **Tags in the link.** You can add short labels to a link, called UTM tags, such as `utm_source=newsletter`. They're the most reliable clue, because you wrote them yourself.
2. **The referrer.** When someone clicks a link, the browser usually tells the next website which site they came from. It happens behind the scenes.
3. **Nothing at all.** If there's no tag and no referrer, the visit is called direct.

So "direct" really means "we don't know". Keep that in mind, as it explains half of the odd things you'll see.

## What each source means

Names vary a little between tools. These are the common ones, with Google Analytics 4 (GA4) as the reference, since [its channel rules](https://support.google.com/analytics/answer/9756891) are published.

| Source | What it means | A typical visitor |
|---|---|---|
| Organic search | They clicked a normal result on Google or Bing | Has a question or a need |
| Paid search | They clicked an ad in search results | Is comparing products |
| Organic social | They clicked a post on LinkedIn, X, Reddit or similar | Was curious for a moment |
| Paid social | They clicked an ad on a social network | Wasn't looking for you |
| Email | They clicked a link in your newsletter | Already knows you |
| Referral | They clicked a link on another website | Trusts that site a bit |
| AI assistants | They clicked a link in ChatGPT, Claude, Gemini or similar | Asked for a recommendation |
| Affiliates | They clicked a partner's tracked link | Read a review |
| Direct | No clue was left | Could be anyone |
| Unassigned | There was a tag, but it fits no rule | Often a tagging mistake |

Two of these tend to confuse people. Visits from Google's AI Overviews count as **organic search** in GA4, and not as AI assistants. And an untagged link in an email often lands in **direct**, because an email program may not pass on any clue.

Each source has its own quirks, and there's a guide for most of them: [SEO](#seo-roi), [AI assistants](#ai-referral-traffic), [LinkedIn](#linkedin-marketing-roi) and [direct traffic](#direct-traffic).

## How to read the report, step by step

### 1. Choose enough time

Look at 28 days or more, and compare with the 28 before. That way, each period has the same number of Mondays. A single week on a small site is mostly chance.

### 2. Look at three numbers together

Visitors tell you how many came. Engagement tells you whether they stayed. Sign-ups or customers tell you whether it mattered. One of these alone can fool you.

Here's what they look like side by side, using the sample data in our PulseARR demo. PulseARR is our own product, and it puts revenue from Stripe next to each source.

| Source | Visitors | Customers | New MRR | Customers per 1,000 visitors |
|---|---|---|---|---|
| Google | 3,925 | 14 | $1,036 | 3.6 |
| X | 2,082 | 6 | $294 | 2.9 |
| Direct | 2,075 | 9 | $591 | 4.3 |
| Product Hunt | 1,529 | 8 | $442 | 5.2 |
| ChatGPT | 607 | 11 | $1,289 | 18.1 |
| Perplexity | 142 | 2 | $298 | 14.1 |

MRR is monthly recurring revenue, or what the new subscriptions bring in each month.

Read down the visitors column, and X looks more than three times as useful as ChatGPT. Read down the MRR column, and ChatGPT brings in over four times as much as X. Nothing about the traffic changed between those two sentences.

### 3. Open up the big rows

A channel is a folder. "Referral" might hold forty websites, and one of them may be doing all of the work. In GA4, change the first column to **Session source / medium** to see the names. Then look at which page people landed on, as that often explains why they came.

### 4. Ask what changed

If a source went up or down by more than a fifth, find the reason before you react. It's usually one of four things: you did something, somebody linked to you, a tag broke, or a robot visited.

### 5. Write down one action

A report you only look at is a hobby. Finish each time with one sentence that starts with "So we'll".

## What to do about what you see

| What you see | What it may mean | What to try |
|---|---|---|
| Many visitors, hardly any sign-ups | Wrong audience, or the page promises something else | Check the landing page against the post or ad that sent them |
| Few visitors, many sign-ups | A good source that's still small | Do more of it before you try anything new |
| Direct above about a third | Missing tags or a redirect that drops them | Tag your emails, documents and apps |
| One website sends lots of visits that last 0 seconds | Possibly robots | Leave it out, and don't celebrate |
| "Unassigned" keeps growing | UTM tags with unusual words | Use the standard ones, such as `email` and `cpc` |
| Stripe or PayPal appears as a source | People coming back from checkout | Add it to your tool's list of ignored referrals |

The second row is the one people skip, because small numbers look unimportant. They're often where the next good channel is hiding.

## First visit or last visit?

People rarely sign up on day one. So when a visitor comes from Google in May and from your newsletter in June, which row do they go in?

It depends on the report. In GA4, **User acquisition** uses the first visit and **Traffic acquisition** uses each visit on its own. PulseARR always uses the first. None of them is wrong. First visit tells you how people find you, and last visit tells you what nudged them to act.

Just don't mix the two in one table. If you'd like to know more, we compare them in [first-touch vs last-touch attribution](#first-touch-vs-last-touch-attribution).

## Where to find the report

- **GA4:** Reports > Acquisition > Traffic acquisition.
- **Plausible, Fathom and similar tools:** on the main page, in a box called Sources, Top sources or Referrers.
- **Search Console:** only covers Google Search, and shows which phrases people typed.
- **PulseARR:** the Channels page, with visitors, customers and MRR on each row.

## How far to trust it

Traffic reports are good at comparing and less good at counting. Ad blockers hide some people. So do declined cookies. One person with a phone and a laptop may be counted twice.

Most of this affects every source a bit, so the order usually holds. There are exceptions, though. Visitors from developer communities block analytics more than most, so Hacker News or GitHub may be bigger than your report says. And word of mouth never shows up at all, as it arrives as a search for your name or a direct visit.

For those, ask people. A single "How did you hear about us?" box at sign-up fills in what no tool can see.

## FAQs

### What are the main sources of website traffic?

Search, social networks, other websites, email, ads, AI assistants and direct visits. For many B2B companies, search and direct are the two largest.

### What's the difference between source and medium?

The source is the exact place, such as `google`. The medium is the type of place, such as `organic` or `email`. A channel is a group of these, such as Organic Search.

### What's a good mix of traffic sources?

There isn't one right mix. It's worth worrying if a single source brings more than about two thirds of your customers, because a change you don't control could hurt you.

### Why do two tools show different sources for the same site?

They use different rules. One may call Product Hunt social and another may call it a referral. They also differ on whose visits count, and on how long they remember a source.

## Your turn

Open your report, set it to the last 28 days and find the source with the best sign-up rate that has at least 100 visitors. Ask yourself what you've done for that source in the past month. If the answer is "nothing", you've just found your next project. And if you want to practice first, [our demo's Channels page](https://app.pulsearr.com/demo) is open to anyone.
