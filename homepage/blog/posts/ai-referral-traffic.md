---
title: How to Track Perplexity, Claude and Gemini Referrals
description: A list of the addresses each AI assistant sends visitors from, what gets lost on the way, and a pattern you can paste into your analytics today.
publish: 2027-01-16T07:32:00-05:00
---

Out of 63 visits from Claude in a recent test, Google Analytics credited Claude with none. In the same test, Perplexity got credit for 57 of its 62. Both sent real people, and only one of them showed up by name.

That test was run by [SparkToro in December 2026](https://sparktoro.com/blog/dark-traffic-study-2026-google-analytics-missed-the-source-of-1-in-5-visits/), with a few hundred volunteers clicking links on purpose. It tells you something useful about AI referral traffic: before you compare assistants, you need to know which ones introduce their visitors and which ones send them in without a word.

Below is a list you can work from. We make PulseARR, an analytics tool that groups these sources for you, and everything in the first half of this guide works with any tool you already have.

## What a referral is, in one paragraph

When you click from one website to another, your browser usually passes along the address of the site you left. That's the referrer. The first website can switch this off, and an app on your phone often has nothing to pass along in the first place. Your analytics tool reads the referrer, and if it's empty, the visit gets called "direct". There's more on that bucket in [what direct traffic really is](#direct-traffic).

## The list: what each assistant passes along

We've put together what three published tests found. They were done at different times, so where they disagree, we've said so.

| Assistant | Look for this source | From the website | From the app |
|---|---|---|---|
| Perplexity | `www.perplexity.ai` or `perplexity.ai` | Arrives reliably | Phone app passes it about 70% of the time, and an older test found the desktop app passed nothing |
| Claude | `claude.ai` | On and off. Tests disagree | Nothing passed in the apps |
| Gemini | `gemini.google.com` | Usually arrives | Mostly missing, around nine times in ten |
| ChatGPT | `chatgpt.com`, sometimes as a UTM tag | Usually arrives | Mostly missing |
| Copilot | `copilot.microsoft.com` | Arrives | Missing from Copilot in Windows |
| Grok | `grok.com` | Missing in the one test we found | Not tested |
| DeepSeek | `chat.deepseek.com` | Part of the time | Not tested |

The app figures for Perplexity, Claude, Gemini and ChatGPT come from [SearchPilot's test in May 2026](https://www.searchpilot.com/resources/blog/how-does-ai-traffic-show-up-in-analytics). The notes on Copilot, Grok, DeepSeek and Perplexity's desktop app come from [Ahrefs, in May 2025](https://ahrefs.com/blog/generative-engines-are-breaking-web-analytics/). Companies change these things without telling anyone, so read the table as "last seen" and check again once in a while.

### Why the Claude results disagree

In 2025, Ahrefs found that Claude passed a referrer in every case they tried. In 2026, SearchPilot saw it come and go, and SparkToro saw nothing at all. The likeliest reading is that something changed in between. If your reports show a few `claude.ai` visits, they're real. If they show none, that doesn't mean nobody came.

### Google's AI answers are a special case

Gemini is a separate product with its own address. AI Overviews and AI Mode, on the other hand, are part of Google Search, and [GA4 counts them as Organic Search](https://support.google.com/analytics/answer/9756891?hl=en). You can't pull them out by referrer, because a click from an AI Overview looks the same as a click on a normal result. If someone promises you an exact figure for that from your website data, it's fair to ask how they got it.

## Set it up once

### In Google Analytics

GA4 has an AI Assistant channel that fills up on its own. To see who's in it, open **Reports > Acquisition > Traffic acquisition**, switch the first column to **Session source**, and search for one name at a time.

To catch all of them with one filter, use this pattern in an exploration or a custom channel group, with the condition set to **matches regex**:

```
(.*\.)?(perplexity\.ai|claude\.ai|chatgpt\.com|openai\.com|deepseek\.com|grok\.com)|gemini\.google\.com|copilot\.microsoft\.com
```

A regex is a pattern for matching text. The `\.` means a real dot, and `|` means "or". To add another assistant later, put its address inside the second pair of brackets with one more `|`. We've kept full addresses in there so it won't pick up blogs that happen to have "claude" in their name.

### In most other tools

Look for a Sources or Referrers report and search for the addresses in the table. Several tools now have an AI report ready-made, and we compared them in [the best AI traffic analytics tools](#best-ai-traffic-analytics-tools).

### In PulseARR

There's nothing to set up beyond the normal script. Perplexity, Claude, Gemini, ChatGPT, Copilot, Grok and DeepSeek are recognized by referrer or by a `utm_source` tag, and they land in a channel named AI search. Switch the grouping from Channel to Source and each one gets its own row, with its visitors, new customers and new MRR. MRR is monthly recurring revenue, the money your subscriptions bring in each month.

We're bound by the same gap as everyone else, though. If the Claude app sends us a visitor with no referrer, that visitor is direct in our reports too.

## Work out how much you're missing

You can't see the hidden visits, and you can estimate them. Here's one way, with made-up numbers.

Say your reports show 120 visits from Gemini last month. You believe about half of Gemini's users click from the website, where nearly everything arrives, and half from the app, where about 9 in 10 go missing.

- From the website: call it *w* visits, all visible.
- From the app: also *w* visits, and only a tenth of them visible.
- Visible in total: *w* + 0.1 × *w* = 1.1 × *w* = 120, so *w* is about 109.
- Real total: about 218, which is 1.8 times what you saw.

The half-and-half split is a guess, and a different guess gives you a different answer. If only a fifth of people used the app, the real total would be around 146. So you wouldn't put this number in a report to investors. It's still useful for one thing: it tells you that "120" is a floor, and roughly how high the ceiling might be.

### Ask people, and compare

The other way in is a question at sign-up: "How did you hear about us?" Offer "ChatGPT or another AI assistant" as one of the choices. If 8% of new customers choose it while your analytics says AI brought 3%, you've learned the size of your blind spot from the people themselves. Our guide to [that question](#how-did-you-hear-about-us-survey) has wording you can copy.

## A monthly routine that takes ten minutes

1. Write down visits from each assistant, along with the sign-ups and customers they brought.
2. Look at which pages they landed on. New pages on that list are worth a read, because an assistant has started pointing to them.
3. Check direct visits to deep pages. A jump in "direct" visits to one long article that nobody would type by hand is often an app you can't see.
4. Once a quarter, click a link to your own site from each assistant and see what your real-time report says. That's the fastest way to learn what changed.

Here's a small table you can paste into a spreadsheet:

| Month | Perplexity visits | Claude visits | Gemini visits | ChatGPT visits | Customers from AI | New MRR from AI |
|---|---|---|---|---|---|---|
| January | | | | | | |
| February | | | | | | |
| March | | | | | | |

Fill in the last two columns even when they say zero. A zero you wrote down is information, and a blank only means you forgot.

## FAQs

### What's the referrer for Perplexity?

`perplexity.ai`, often with `www.` in front. Searching for "perplexity" finds both. It's the best behaved of the three in this article's title, so if you see any AI referrals at all, this may well be one of them.

### Why does Gemini traffic appear as Google traffic?

Some of it can. SearchPilot saw a small share of visits from Gemini's phone app arrive looking like ordinary Google search. Visits from AI Overviews always count as Google search, since that's where they happen.

### Can I add UTM tags to links that AI assistants show?

Not to the links an assistant picks for itself. It links to whatever address it found. You can tag links you control, such as one in your own custom GPT or a help document people paste into Claude, and then you'd know where those came from.

### Should I block AI bots if they don't send much traffic?

That's a separate decision from tracking. Blocking a bot may keep you out of answers altogether, and then there'd be no visits to measure. If you're unsure, watch for a few months before you decide.

## One thing to do this week

Ask each assistant a question your product answers, and click through to your site if it links to you. Then look at what your analytics recorded. You'll know in five minutes which ones your setup can see. If you'd like to compare that with a report where AI visitors and revenue share a row, the [PulseARR demo](https://app.pulsearr.com/demo) has Perplexity and ChatGPT in its sample data, and you're welcome to click around for as long as you like.
