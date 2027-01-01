---
title: How to Track ChatGPT Traffic and the Revenue It Brings
description: See who ChatGPT sends to your site, then match those visits to paying customers. Two ways to do it, one in GA4 and one with Stripe, plus the gaps.
publish: 2027-01-13T07:39:00-05:00
---

Open your analytics tool, go to the sources report, and search for "chatgpt". If someone has clicked through from an answer in the last few months, there's a good chance you'll find a row called `chatgpt.com`. That's your ChatGPT traffic, and you can read it today without installing anything new.

The harder question is what those visits are worth. A visit costs you nothing and pays you nothing. What you'd like to know is whether the person who came from ChatGPT in March is paying you $49 a month in May. For that, the visit and the payment have to be joined together, and this guide shows you how.

We make PulseARR, which does that joining for companies who bill through Stripe, so we have a stake in this topic. You'll find a way to do it without us below too.

## How ChatGPT shows up in your reports

There are two clues that a visitor came from ChatGPT. Most come with at least one of them.

**The referrer.** When someone clicks a link in a browser, the browser usually tells your site which website they were on. From ChatGPT's website, that's `chatgpt.com`. Older visits may say `chat.openai.com`, its address before the move.

**The tag.** ChatGPT also adds `?utm_source=chatgpt.com` to many of the links it shows as sources. [SearchPilot, who tested this in 2026](https://www.searchpilot.com/resources/blog/how-does-ai-traffic-show-up-in-analytics), found that the tag comes without a `utm_medium`, which matters in a moment.

Then there are the visits with neither clue. The same test found that clicks from ChatGPT's phone app arrived with no referrer almost every time. In a larger test by [SparkToro in December 2026](https://sparktoro.com/blog/dark-traffic-study-2026-google-analytics-missed-the-source-of-1-in-5-visits/), Google Analytics credited ChatGPT for 78 out of 87 visits and called the other 9 direct or unknown. So about one in ten went missing there, and your share will depend on how many of your readers use the app.

## Way 1: count the visits in GA4

GA4 is the current version of Google Analytics, and it's free. Since May 2026 it has had a channel called **AI Assistant**.

1. Go to **Reports > Acquisition > Traffic acquisition**.
2. Look for the **AI Assistant** row. It holds ChatGPT together with Gemini, Copilot and others.
3. Change the first column to **Session source** and search for `chatgpt` to see it alone.
4. Compare the two. If the source search gives you more visits than the channel does, some are being filed elsewhere.

That last step catches something easy to miss. Google puts a visit in AI Assistant when its medium is [exactly "ai-assistant"](https://support.google.com/analytics/answer/9756891?hl=en), and it sets that medium when it recognizes the referrer. A visit with the tag and no referrer can land in **Unassigned** instead. It's still counted, in a place you weren't looking.

If you'd like ChatGPT to have a permanent row of its own, we've written out the steps and the pattern to paste in [how to see ChatGPT traffic in GA4](#ga4-chatgpt-traffic).

### What GA4 can tell you about money

If you mark a sign-up as a key event, you can compare how often ChatGPT visitors sign up with everybody else. That's useful, and it's as far as the standard setup goes for most subscription companies. GA4 only learns about a payment if you send it one, and it won't hear about the renewal in month four or the cancellation in month five unless you build that as well.

## Way 2: match the visits to Stripe payments

Stripe knows who pays you, how much, and whether they're still here. It has no idea where anyone came from. So the job is to carry one small piece of information from the first visit to the checkout.

### With PulseARR

Our script gives each new visitor a random ID, kept in a cookie on your own domain. Your server passes that ID to Stripe when the person subscribes. From then on, the payment and the first visit belong to the same customer. If the ID goes missing, we can also match by email when a signed-in visitor uses the same address in Stripe.

ChatGPT is recognized by its referrer or its tag and appears in a channel called AI search, next to Perplexity, Claude and Gemini. Here's what that looks like with the sample data from our demo:

{{chart:channels}}

| Source (sample data) | Visitors | New customers | New MRR | New MRR per visitor |
|---|---|---|---|---|
| ChatGPT | 607 | 11 | $1,289 | $2.12 |
| Google | 3,925 | 14 | $1,036 | $0.26 |
| Product Hunt | 1,529 | 8 | $442 | $0.29 |

MRR is monthly recurring revenue, the amount your subscriptions bring in each month. In this pretend company, Google sends more than six times the visitors and ChatGPT brings more money. Your own numbers could easily go the other way, which is why it helps to look before you decide anything.

### Without PulseARR

If you have a developer and only need a rough answer, you can save the source yourself. This script keeps the first one it sees for 90 days:

```html
<script>
(function () {
  if (document.cookie.includes("first_source=")) return
  var tag = new URLSearchParams(location.search).get("utm_source")
  var from = document.referrer ? new URL(document.referrer).hostname : "direct"
  document.cookie = "first_source=" + encodeURIComponent(tag || from) +
    "; max-age=7776000; path=/; SameSite=Lax"
})()
</script>
```

Your server then reads `first_source` and adds it to the subscription's metadata when it creates the Stripe checkout. Metadata is a set of private labels that Stripe stores for you and [lets you search](https://docs.stripe.com/metadata). Later, you'd look for subscriptions labelled `chatgpt.com` and add them up.

It works, and it's a bit of upkeep. You'd be responsible for cleaning up the labels, working out MRR, and noticing who canceled. This cookie also isn't needed for your site to run, so in some countries you'd have to ask before setting it. It's worth checking the rules with a lawyer.

## Read the numbers without fooling yourself

ChatGPT's numbers are usually small, and small numbers jump around. Say you got 80 visitors from ChatGPT last month and 2 of them subscribed. That's 2.5%. If one of the two had gone to lunch and forgotten about you, it would be 1.25%. Neither figure is wrong. There just isn't enough there to lean on yet.

A rule we find handy: wait until a source has brought at least 5 customers before comparing it with anything. Until then, write the number down and keep going.

It also helps to look at who stays. A source that brings 10 customers who all leave by summer is worth less than one that brings 4 who don't. We go through that in [churn by acquisition channel](#churn-by-acquisition-channel).

## Once you know, what can you do about it?

Look at the pages ChatGPT visitors land on first. Those are the pages it chose to link to, so they're your best hint about what it finds useful. In many cases you'll see a comparison, a pricing page or a page that answers one narrow question.

Here's a way to act on what you find:

| What you see | What to try next |
|---|---|
| Visitors and customers | Keep those pages current, especially prices and dates, and write another on a nearby question |
| Visitors, no sign-ups | Read the page as a newcomer. Does it say what you sell, and is there a clear next step? |
| Sign-ups, no payments | Ask a few of them what they expected. ChatGPT may be describing you a little wrong |
| Nearly no visitors | Ask ChatGPT the questions your customers ask, and see who it mentions |

That third row is more common than you'd think. If an assistant tells people you have a feature you don't have, they'll sign up, look for it, and leave. A plain sentence on your own site about what you do and don't offer can help correct it over time.

## FAQs

### Does ChatGPT traffic show up in Google Search Console?

No. Search Console only covers Google Search. ChatGPT visits appear in your website analytics, and your server logs may show its bots reading pages as well. A bot reading a page isn't a person, so keep the two apart.

### Why is my ChatGPT traffic labelled "direct"?

Probably because the person clicked in the phone app, or copied your address into a new tab. In both cases nothing tells your site where they were. You can't recover those visits one by one, though a "How did you hear about us?" question at sign-up picks up some of them.

### Can I see what someone asked ChatGPT before visiting?

No, ChatGPT doesn't pass that along to your site. You can make a fair guess from the page they landed on. Some tools estimate popular prompts from outside, and those are estimates about everybody, so they can't tell you about your own visitors.

### Is it worth tracking if I only get a few visits a week?

Yes, as long as it takes no effort. Set it up once and let the history build. In six months you'll have something to compare with, which you can't create afterward.

## Start with the search box

Before you set up anything, spend two minutes searching your sources for "chatgpt" over the past 90 days. If you find a steady trickle, joining it to payments is a sensible next job. To see the finished picture first, have a look around [our demo's channels screen](https://app.pulsearr.com/demo/channels), where the ChatGPT row is waiting for you. And if other assistants interest you too, we've covered [Perplexity, Claude and Gemini](#ai-referral-traffic) separately.
