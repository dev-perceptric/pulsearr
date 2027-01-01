---
title: What Is Direct Traffic, and Why Do You Have So Much?
description: Direct traffic means your analytics couldn't tell where a visit came from. See what hides in there, how to test for it, and seven fixes in order.
publish: 2027-02-27T09:10:00-05:00
---

Direct traffic is the "we don't know" pile. When someone reaches your website and their browser gives no clue about where they came from, your analytics tool files the visit under direct.

The name suggests people typing your address, and some do. But the pile also holds clicks from emails, PDFs, chat messages and phone apps that left no trace. That's why it's so large. The good news is that some of it is easy to label, and the list of fixes below starts with the ones that usually recover the most.

## What counts as direct

An analytics tool looks for two things: a tag in the link, such as `utm_source=newsletter`, and a referrer, which is the previous website's address passed along by the browser. If both are missing, the visit is direct. In Google Analytics 4 (GA4), it shows as `(direct) / (none)`.

Here's what ends up in there, with what you can do about each:

| How they got to you | Why there's no clue | Can you fix it? |
|---|---|---|
| Typed your address or used a bookmark | There's nothing to report | No, this is real direct traffic |
| Clicked a link in an email program | Programs on a computer don't pass a referrer | Yes, with tags |
| Clicked a link in a PDF, slide or Word file | It isn't a web page | Yes, with tags |
| Tapped a link in WhatsApp, Slack or Teams | Many apps don't say where the click came from | Only for links you share yourself |
| Came through a redirect that dropped the tags | The clue was lost on the way | Yes |
| Clicked a link marked `noreferrer` | The other site asked browsers not to tell | With tags, if it's your link |
| Uses a privacy tool | It removed the clue | No |

Google gives a [similar list](https://support.google.com/analytics/answer/15258820) in its help pages, including missing tags, redirects, offline documents and ad blockers.

## How much direct traffic is too much?

We haven't found a trustworthy benchmark, so be careful with any article that gives you one exact number. It depends on who you are. A well-known product with daily users gets a lot of people typing its name. A three-month-old startup shouldn't.

A better question is *where* they land. Nobody types a long address from memory.

**Try this test.** Open your report, keep only direct visits and list the landing pages. In GA4, go to **Reports > Engagement > Landing page** and add a filter for Session default channel group, exactly matching Direct. Then sort them into three groups.

| Landing page | What it probably is |
|---|---|
| Home page | Mostly people who know you |
| Sign-in page or app | Your own customers |
| Deep pages, such as `/blog/how-to-set-up-webhooks` | Lost clues |

Here's a made-up site with 2,000 direct visits: 700 on the home page, 800 on the sign-in page and 500 on deep pages. So 40% of the pile is existing customers signing in, and 25% is missing its source. Only those 500 are worth chasing. It's a much smaller problem than "2,000 unknown visits" sounded like.

## Seven fixes, in the order to try them

### 1. Take out your own team and your own customers

Your team and your customers usually arrive with no source, because they have you bookmarked. [Excluding your own visits](#exclude-internal-traffic-ga4) is quick. For customers, look at *new* visitors when you judge marketing.

### 2. Tag every link in your emails

This is often the biggest win. Newsletters, welcome emails, invoices, even the link in your signature: if it isn't tagged, a good part of those clicks turn into direct.

```
https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=june-update
```

Most email tools can add this for you. Look for a setting called "Google Analytics tracking" or "UTM tracking" and switch it on once.

### 3. Check that your redirects keep the tags

A redirect sends people from one address to another, for instance from `http` to `https`, or from `example.com` to `www.example.com`. Some of them throw away everything after the question mark.

You can test it in ten seconds. Open this, with your own domain:

```
http://example.com/?utm_source=test&utm_medium=test&utm_campaign=test
```

When the page has loaded, look at the address bar. If the tags are still there, you're fine. If they're gone, ask your developer to keep the query string in the redirect. Do the same with a few old pages and with your short links.

### 4. Tag links in documents and apps

PDFs, slide decks, help articles inside your product, your app on phones and your desktop app all need tags. Think of it this way: if a link doesn't live on a web page, it needs one.

### 5. Tag what you post in chats and communities

When you share a link in a Slack group or a WhatsApp chat, use a tagged one. You can't control what others paste, and that's fine. This type of sharing between people is sometimes called dark social, and a part of it will always stay hidden.

### 6. Look for pages without the script

If a landing page has no analytics script, the visit isn't counted there. When the person clicks through to a page that does have it, their visit seems to begin in the middle of your site, and the original source is lost. Check pages made with other tools, such as a separate landing page builder or a help center.

### 7. Ask

Put an optional "How did you hear about us?" question on your sign-up form. It's the only way to learn that somebody heard about you on a podcast and typed your name. We have tips on the wording in [our guide to that question](#how-did-you-hear-about-us-survey).

## A mistake to avoid: tagging your own pages

It's tempting to add UTM tags to buttons on your own website, to see which one gets clicks. Please don't. When a visitor from Google presses a button tagged `utm_source=homepage`, that tag can replace Google as their source in your reports. Use an event to count button clicks.

## Direct traffic and ChatGPT

AI assistants add to this pile as well. ChatGPT normally tags the links it shows. But in October 2026, [a bug removed those tags](https://www.seroundtable.com/utm-parameters-missing-chatgpt-42299.html) for about a week, and on the pages one analyst watched, direct visits rose almost as much as ChatGPT visits fell.

So if direct jumps on a certain date and you changed nothing, look at which *other* source dropped that day. The two movements together usually tell the story.

## Why two reports disagree about direct

In GA4, a direct visit doesn't erase what came before. Say someone finds you through Google on day 1 and types your address on day 68. GA4 [still credits Google](https://support.google.com/analytics/answer/9191807) for the second visit, because it looks back 90 days for a real source.

Other tools, and GA4's own raw data, may call that second visit direct. That's why a privacy-friendly tool that doesn't remember people often shows far more direct traffic than GA4 does for the same website. Neither is broken.

PulseARR, our own tool, credits the first visit it saw. So a customer who found you on Google and came back directly five times still counts for Google. If their very first visit had no clue, they're under Direct, like anywhere else. We can't rescue a source that was never sent, and no tool can.

## Is direct traffic good or bad?

Neither. It's worth looking at what it brings. In our demo's sample data, Direct has 2,075 visitors, 9 customers and $591 in new MRR (monthly recurring revenue). That's fewer visitors than Google and a better rate of turning them into customers, at 4.3 per 1,000 against 3.6.

That makes sense. People who come straight to you have often heard about you from someone they trust. So a rise in direct visitors to your *home page* can be a sign that word of mouth is working.

## FAQs

### Does direct traffic mean people typed my address?

Only for some of them. It means no source was passed on. Typing and bookmarks are two reasons among many.

### Why did my direct traffic suddenly go up?

Common reasons are an email sent without tags, a new redirect, a cookie banner change or robots. Check which landing page grew, and on what day it began.

### Can I get the source of old direct visits?

No. If the clue wasn't recorded at the time, it can't be added later. Your fixes work from now on.

### Is direct traffic good for SEO?

There's no solid evidence that it improves your rankings. It can be a sign that people know your name, which helps in other ways.

## Begin with the landing page test

It takes five minutes, and it turns a vague worry into a number. If most of your direct visits land on the home or sign-in page, you can relax. If a third land deep in your site, start with fix 2 this afternoon. And if you're curious how much your own "unknown" visitors are worth, [see how the demo lists Direct](https://app.pulsearr.com/demo) next to every other source.
