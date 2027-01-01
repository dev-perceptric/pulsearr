---
title: PulseARR vs Rybbit: Revenue or Replays? (2027)
description: Rybbit is open source with session replays. PulseARR shows MRR for each channel. Compare price, setup and limits to see which one you'd use.
publish: 2027-02-17T16:28:00-05:00
---

Watching a recording of someone struggling with your sign-up form is useful. So is knowing that a small podcast brought you more monthly revenue than all of your search traffic. Rybbit does the first. PulseARR does the second. Neither does both, and that makes this an easier choice than most.

Pick Rybbit if you want open source code, session replays, funnels, or a copy you can run on your own server. Pick PulseARR if you bill subscriptions through Stripe and want monthly recurring revenue, or MRR, next to every channel.

PulseARR is ours, and we'd like you to choose what you'll still be glad about in six months. So we've been careful with Rybbit's side. All of it comes from Rybbit's website and docs, checked on January 1, 2027.

## Quick comparison

| | PulseARR | Rybbit |
|---|---|---|
| Who it's for | SaaS companies on Stripe | Nearly any website or web app |
| Open source | No | Yes, under AGPL |
| Self-hosting | No | Yes, free |
| MRR and churn by channel | Yes | No |
| Session replays | No | Yes, on Pro or self-hosted |
| Funnels and journeys | No | Yes |
| Live view | Visitors, and a feed of payments | Visitors, and a globe |
| Cookies | First-party | None by default |
| Trial | 2,500 events free, no card | 7 days, card needed |
| 100,000 a month | $19 | $19, or $39 with replays |

## What each one shows you

![Rybbit's dashboard, as shown on its homepage](images/rybbit.webp)

Rybbit has a clean main page with visitors, sources, pages and countries, and a long menu beside it. There are funnels, journeys, retention, errors, page speed and a profile for each user. Its globe shows visits appearing around the world, and it's good fun to leave on a second screen during a launch.

Its replays are the big draw. You can watch what a visitor did, where they paused and what they clicked. If your sign-up rate dropped last week and you can't guess why, ten recordings will often tell you.

![Channels in the PulseARR live demo](images/pulsearr-channels.webp)

PulseARR has fewer screens, and each has money on it. Channels shows visitors, new customers, new MRR and churned MRR on one row. Click a customer and you'll see the pages they read, from their first visit to their first payment. There's also a feed of upgrades, cancellations and failed payments as they come in.

## A question neither can answer alone

Here's an invented case that shows the edge of each tool.

A founder sees that 1,200 people came from Reddit last month and nobody paid. What should she do?

**With PulseARR,** she'd see the facts in one row: 1,200 visitors, 0 customers, $0. In the row below, 90 visitors from a partner's website led to 4 customers and $196 in MRR. She'd probably spend next week on partners. She still wouldn't know what went wrong with Reddit.

**With Rybbit,** she'd filter by Reddit and watch a few recordings. Perhaps everyone taps a button that doesn't work on phones. She'd fix it. She wouldn't see which channels pay, unless she compares dates with Stripe by hand.

Which discovery is worth more? If you have a few sources and a leaky page, it's the button. If the page works and you have six sources fighting for your time, it's the table.

## Could you track revenue in Rybbit?

Partly. Rybbit lets you send [your own events with extra details](https://rybbit.com/docs/track-events), so a developer could record "subscribed" with a plan name and an amount. Something like this:

```js
rybbit.event("subscribed", { plan: "pro", amount: 49 })
```

You'd then see how many people subscribed and filter that by source. For a young product with one plan, this may be all you need, and you'd avoid paying for a second tool.

It stops being enough when things change after the sale. The event doesn't know that the customer moved to a yearly plan in March, used a coupon in April and left in June. Rybbit's docs don't describe a Stripe connection or a revenue report that would follow along. PulseARR reads those changes from Stripe and updates the channel's numbers.

## What they cost

Both charge by volume, and the first step at Rybbit is 100,000.

| Events or pageviews a month | PulseARR | Rybbit Standard | Rybbit Pro |
|---|---|---|---|
| 10,000 | $9 | $19 | $39 |
| 100,000 | $19 | $19 | $39 |
| 500,000 | $49 | $49 | $99 |
| 1 million | $69 | $69 | $139 |

On monthly billing, Standard costs the same as PulseARR from 100,000 up. Paid yearly, Rybbit takes off more: you get four months free, and we take off 20%. At 100,000 a month, a year of Standard comes to about $152 and a year of PulseARR is $182.40.

Limits differ too. [Rybbit's Standard plan](https://www.rybbit.com/pricing) covers 5 websites and 3 people. Pro has no limit on either. [PulseARR's one plan](https://pulsearr.com/pricing/) covers 20 websites and your whole team.

Pro includes replays for up to 10% of your event limit, so 10,000 a month on the $39 plan. That's far more than any team will watch.

## Hosting Rybbit yourself

If you have a server with 2 GB of memory and a domain name to point at it, you can run Rybbit for free. [Its comparison page](https://rybbit.com/docs/self-host-vs-cloud) says to allow 30 to 120 minutes, and there are scripts for installing and updating.

Replays have no quota there, which is generous. You'd go without page speed reports, email reports, Search Console data and sign-in with Google. Password reset emails don't work on a self-hosted copy either, so store your login safely.

PulseARR can't be self-hosted. If your company requires it, you've got your answer.

## Privacy

Rybbit doesn't set cookies by default. It recognizes a browser by its details instead. If you choose to tell Rybbit who a signed-in user is, it stores that ID in the browser.

PulseARR uses a few first-party cookies so it can remember where someone first came from, even if they buy two months later. If your visitors need to be asked first, our script can wait until they say yes.

Replays need extra thought. Rybbit hides what people type into forms by default, but a page can still show a name or an order number. Check a few recordings of your own account first, and mention recording in your privacy policy. A lawyer can tell you whether you need consent where you operate.

## Where Rybbit is the better choice

- You want to see why people leave, and not only that they left.
- You run a blog, a shop, a docs site or a free app. PulseARR has nothing to offer there.
- You don't use Stripe.
- You want to read, change or host the code.
- You need funnels or user retention.
- You'd like analytics without cookies.

## Where PulseARR is the better choice

- You already have paying subscribers and want to know where they came from.
- You need churn and retention for each channel, so you don't pour money into one whose customers leave.
- You want MRR that matches Stripe, checked every night.
- You have past Stripe data and want to see it on day one.
- You have more than five sites and don't want to pay $39.

## Can they run together?

Yes, and we think it's a good pair. Self-host Rybbit, or take Standard, for behavior. Use PulseARR for money. At 100,000 events each, that's $38 a month on Standard and $58 on Pro.

Start with one, though. Open it every Monday for a month. Add the second only when you've asked a question twice that the first couldn't answer.

## FAQs

### Is Rybbit really free?

The self-hosted version is, apart from your server. The cloud version has a 7-day trial that asks for a card, and then it's $19 a month for 100,000 pageviews.

### Does PulseARR have session replay?

No, and we'd rather say so plainly than stretch the truth. If that's what you need, compare [session replay tools](#best-session-replay-tools), where you'll find free options as well.

### Is Rybbit good for SaaS?

Yes, for the product and website side. Its user profiles, funnels and retention fit an app well. It leaves subscription revenue to other tools.

### Which one has better live data?

Rybbit updates its screen faster and has the globe. PulseARR shows paying customers first and includes money, so you can see someone who pays you $99 a month reading the cancellation page. Pick by what you'd do with it.

## What to do next

Write down the last three questions you had about your website. If most of them start with "why did they...", go to [Rybbit's site](https://rybbit.com/) and start there. If most start with "where did our customers...", look around [the PulseARR demo](https://app.pulsearr.com/demo), which is full of sample data and needs no account. If you got a mix, try [the Umami alternatives](#umami-alternatives) we've compared, as Rybbit has some close relatives.
