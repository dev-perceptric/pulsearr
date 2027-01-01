---
title: Fathom Analytics Review (2027)
description: Fathom gives you 50 websites, unlimited teammates and cookie-free reports for $15 a month. Here's who it suits, what's missing, and how it handles sales.
publish: 2027-02-10T09:42:00-05:00
---

Some people have one website and think about it all day. Others have fourteen: the main business, two old projects, a sister's bakery, and nine clients. Fathom was made with room for the second group, and that's the main thing to know about it.

It's a private, easy-to-read traffic tool that costs $15 a month, and the price covers up to 50 websites and as many people as you like. We think it's a great buy if you look after several sites. If you have one small one, or you need to study how people move through your product, there are better fits.

Our interest in this: we make PulseARR, which is also an analytics tool. This review draws on Fathom's website, help docs and public demo, with prices and features checked on January 1, 2027. We haven't used Fathom on our own site.

## What Fathom is

Fathom is a hosted website analytics tool from a small, independent Canadian company that says it has no outside investors. It counts visitors without cookies and shows the results on one page. You pay for pageviews, and there's only one plan, so you never have to work out which tier has the feature you need.

## What you see when you log in

![Fathom's public demo dashboard](images/fathom.webp)

You can try this yourself, because [the demo](https://app.usefathom.com/demo) is a working dashboard. A dark strip along the top shows people on the site now, visitors, pageviews, average time and completed events. Under the chart are boxes for pages, referrers, devices, countries, campaigns and events.

Two details in there are easy to miss:

- **The AI tab beside Referrers.** It groups visits from ChatGPT, Claude, Gemini and similar tools, and it works on data you've already collected.
- **Secondary dimensions.** Open any box in detail and you can split it again, such as countries by browser or campaigns by device. It's the closest Fathom gets to a custom report.

There's also an all-sites page, where every website gets its own small chart. If you manage a lot of them, that's probably the page you'd keep open.

## What we like about it

**The price includes everyone.** Since teams arrived, every size comes with unlimited members. You choose which sites an editor or viewer can see, so a client only finds their own.

**Sharing is well thought out.** You can make a [separate link for each person](https://usefathom.com/docs/features/shared-dashboards), add a password, set an end date, and cancel one without breaking the others. That's a lot nicer than changing one password for everybody when a contractor leaves.

**The docs tell you how numbers are made.** Fathom rebuilt its engine in early 2026 and published [a long page on how each metric works](https://usefathom.com/docs/start/measurement), including why your numbers may have changed. Few companies do that so openly.

**The first source sticks all day.** If someone arrives from Google in the morning and buys in the afternoon, Google still gets the credit.

**You can clean up mistakes.** If your own team's test visits got counted, you can filter down to them, remove them, and undo it if you picked the wrong ones.

## What's missing

**There are no funnels or journeys.** You can see that 300 people reached your checkout and 90 finished. You can't see the path in between, and that's often where the answer is.

**It won't tell you about one person.** That's the promise Fathom makes, so we don't count it as a fault. It does mean questions such as "what did this customer read before buying?" have no answer here.

**Tomorrow is a new visitor.** The code that stands for a visitor changes at midnight UTC. Someone who reads your article tonight and buys tomorrow looks like two people, and the sale belongs to tomorrow's source.

**The trial is short.** Seven days with a card on file is tight next to Plausible's 30 days without one.

**Small sites overpay.** There's no plan under 100,000 pageviews.

**Visitors outside the EU are processed in the US.** EU visitors stay in the EU automatically, and you can send everyone there with [a different script](https://usefathom.com/docs/script/eu-isolation). If your policy needs it, remember to make that change yourself.

## How Fathom handles sales

Your website can send an amount with any event. It's one line:

```js
fathom.trackEvent('course purchase', { _value: 12900 }); // $129.00, in cents
```

After that, you can filter by a source and see what its visitors spent. For a shop, a course or a theme, where people pay once on your site, this is useful and it's included at every price.

Try to put it on the page people see after paying. If it's on the "Buy" button, you'll also record everyone who pressed it and then changed their mind.

Subscriptions are harder. Say you sell a $29 plan, and this month 10 people join while 6 older customers leave. Fathom would show $290 in completed sign-ups. Your monthly revenue only went up by $116. Both figures are true, and you'd need your billing tool, or an analytics tool that reads it, to see the second one. That's the job we built PulseARR for, and [PulseARR vs Fathom](#pulsearr-vs-fathom) covers how the two differ.

## What it costs

| Monthly pageviews | Price | Websites |
|---|---|---|
| 100,000 | $15 | 50 |
| 200,000 | $25 | 50 |
| 500,000 | $45 | 50 |
| 1 million | $60 | 75 |

Yearly plans cost ten months' worth. Extra sites come in packs of 50 for $10 a month. Custom events and API requests use up pageviews as well, so go easy on tracking every button. The [pricing page](https://usefathom.com/pricing) has the larger sizes, and our [guide to Fathom's pricing](#fathom-analytics-pricing) works through what different businesses would pay.

## Should you choose Fathom?

We'd give it a clear yes for these people:

- Freelancers and small agencies who want each client to see their own numbers
- Founders with a handful of projects and one budget
- Teams where lots of people want a login
- Anyone leaving Google Analytics who wants the history to come along

And a "probably not" for these:

- **A single small site.** Plausible has a $9 plan, and Umami has a free one.
- **A product team that needs funnels or retention.** Umami, OpenPanel or PostHog will serve you better.
- **A company that requires open source or self-hosting.** Fathom is hosted only.
- **A SaaS business choosing between paid channels.** You'd want to see subscriptions, not only sign-ups.

If you're torn between this and its closest rival, [Plausible vs Fathom](#plausible-vs-fathom) has the prices lined up at each size.

## Verdict

Fathom is focused, fairly priced and pleasant to read. Its makers chose to do a few things and to include them for everyone, and that makes it restful to own. The gaps are real, but they're easy to see in advance, so you can decide before you pay.

## FAQs

### Is Fathom Analytics any good?

For straightforward website traffic, yes. It's readable, it's private, and the price includes things others charge extra for, like more sites and teammates.

### Is Fathom Analytics GDPR compliant?

Fathom says it's built to help you comply, and that it keeps EU visitors' data in the EU while it's processed. What you need to do depends on your business, so check with someone who knows your local rules.

### Does Fathom have funnels?

They're not among its listed features. You can track the start and end of a process as events and compare the totals.

### Who owns Fathom?

Fathom describes itself as independent and bootstrapped, with no venture capital. It's based in Canada.

### Can I self-host Fathom?

No. Umami, Matomo and Plausible's Community Edition are good places to look if that's important to you.

## If you decide to try it

Add your busiest website and your most neglected one. The busy one shows you whether the dashboard answers your questions. The neglected one often turns up a page that's been getting visits for years while nobody noticed.

If you also sell subscriptions, you can see what the other half of the picture looks like in the [PulseARR demo](https://app.pulsearr.com/demo), with no sign-up and nothing to install.
