---
title: Amplitude Pricing Explained (2027): Where Free Ends
description: Amplitude's free plan covers 2 million events, but 10 saved charts may stop you first. See every price step, a worked example and the plan limits.
publish: 2027-03-08T09:49:00-05:00
---

Ask people where Amplitude's free plan ends and they'll say 2 million events. For a small team, that's rarely the limit that bites. You'll probably run into the 10 saved charts first, sometime around your second month.

So this guide covers two endings: the one in the price list, and the one you feel. Both have a cheap way out, because the next plan up also starts at $0.

We make PulseARR, a tool for a different part of analytics, and it gets a brief mention further down. Prices and features come from [Amplitude's pricing page](https://amplitude.com/pricing) and documentation, checked on January 1, 2027.

## Four plans, two with a price

| | Free | Plus | Growth | Enterprise |
|---|---|---|---|---|
| Price | $0, no card | $0 for 2 million events, then by usage | Quote | Quote |
| Events a month | 2 million | Up to 70 million | Custom | Custom |
| Session recordings a month | 10,000 | 10,000 | 20,000 | Custom |
| Saved charts | 10 for the whole company | Unlimited | Unlimited | Unlimited |
| Saved groups of users (behavioral cohorts) | None | 20 | Included | Included |
| Heatmaps and alerts | No | Yes | Yes | Yes |
| Custom formulas | No | Yes | Yes | Yes |
| Test results | No | No | Yes | Yes |
| Data you can look back on | 1 year | 2 years | Custom | Custom |
| Help from support | No | Online | Yes | Yes |

Seats are unlimited on all four, so nobody has to share a login.

## Five places the free plan ends

Here they are in the order a small company usually meets them.

**1. Ten saved charts.** That's ten for everyone together, not each. A founder saves four, a marketer saves three, a developer saves three, and you're done. You can still make new charts and look at them. You just can't keep them.

**2. No saved groups of users.** "People who used the calendar three times in their first week" is the kind of group that product analytics is for. On Free, you can't save one and compare it with everybody else.

**3. No formulas.** Want "exports per active user"? That's one number divided by another, and dividing starts on Plus.

**4. No alerts.** If sign-ups break on a Saturday, you'll find out on Monday.

**5. Two million events.** Last, for most.

The good news is that Plus fixes all of the first four, and it's still $0 up to 2 million events. What it asks for is a card. So if you've hit a wall on Free, you don't need a budget meeting. You need a card and a reminder to watch your volume.

Amplitude's page doesn't spell out what happens to a Free account that goes past 2 million events. If you expect to be close, ask them before you depend on it.

## What Plus costs

| Events a month | Paid monthly | Paid yearly, per month |
|---|---|---|
| 2 million | $0 | $0 |
| 3 million | $94 | $75 |
| 5 million | $281 | $225 |
| 7.5 million | $495 | $396 |
| 10 million | $720 | $576 |
| 15 million | $1,170 | $936 |
| 20 million | $1,575 | $1,260 |
| 30 million | $2,450 | |
| 50 million | $4,140 | |

Divide the price by the events you actually pay for, and you'll see it barely moves. At 3 million you pay $94 for 1 million extra. At 10 million it's $720 for 8 million, which is $90 each. So you can predict your bill with one line:

**(your monthly events in millions minus 2) × $94**

It's slightly high at larger volumes, and that's a good side to be wrong on. For 6 million events, it gives $376.

If those prices look familiar, you've seen Mixpanel's. The two match at every step we compared, up to 35 million events a month. Above that, Mixpanel is cheaper. So for a small company, the price shouldn't decide between them, and our [Mixpanel vs Amplitude](#mixpanel-vs-amplitude) comparison looks at what should.

## A worked example

Take a made-up company called Larkdesk, which sells a shared inbox for support teams. It has 900 customers, with 5,000 people active in a month.

Support work is busy work. Each person opens about 30 conversations a day, 20 days a month. If Larkdesk tracks "opened a conversation" and "sent a reply," that's 60 events a day for each person.

5,000 × 60 × 20 = **6 million events a month**

By the table and our formula, that's about $376 a month.

Now look at those events again. Does anyone need to know about every single reply? Larkdesk wants to learn which teams are active, which ones use templates and who's slowing down. So it changes the plan: it sends one event for each person each day, called "worked in inbox," with the number of replies attached as a detail.

5,000 × 1 × 20 = 100,000 events. Add 15 other events per person a month for things like inviting teammates and using templates, and that's 75,000 more.

New total: **175,000 events a month, and $0.**

They gave up the exact time of each reply. They kept every answer they wanted. That's usually the trade, and it's worth asking about any action people repeat all day.

## Autocapture counts too

Amplitude can record page views, clicks and form activity without custom code. It's useful in your first week. It also [adds to your event volume](https://amplitude.com/docs/data/autocapture), so check the count under Settings after a few days, before you let it run for a year.

A simple approach is to keep page views and sessions, turn off the rest, and add the handful of clicks you care about by hand.

## When you'd need Growth

Growth and Enterprise prices are by quote, so plan for a sales call. These are the usual reasons a smaller company ends up there:

- **You want to read the results of a test.** You can start one experiment on Free or Plus, and the results begin on Growth.
- **You need revenue over time.** The [lifetime value chart](https://amplitude.com/docs/analytics/charts/revenue-ltv/revenue-ltv-interpret) is for Growth and Enterprise.
- **A customer wants company sign-in.** Single sign-on starts there as well.

If only the first one is pulling you up, look at Mixpanel or PostHog, which show experiment results without a sales call.

Before the call, write down your monthly events, the one feature you need, and the price at which you'd walk away. It keeps the conversation short.

## A free year for startups

Companies with under $10 million in funding and fewer than 20 employees can apply for a free year of Growth. It's a generous offer. Use the year to find out which Growth features you'd miss, and ask now what year two would cost, while you still have the freedom to say no.

## Is Amplitude worth paying for?

It is when somebody on your team looks at behavior every week and changes the product because of it. At $94 or even $281 a month, one good decision covers it.

It isn't if you only open it to see where visitors come from. That's a small part of what you'd be paying for, and simpler tools do it for less. PulseARR, for one, costs $19 a month for 100,000 events and puts your new Stripe revenue beside each marketing channel. It has none of Amplitude's product reports, so the two solve different problems. If you want to browse, here are [11 Amplitude alternatives](#amplitude-alternatives) sorted by job.

## FAQs

### Is Amplitude free?

Yes. The Free plan includes 2 million events and 10,000 session recordings a month, with unlimited teammates and no time limit. You can save 10 charts in total.

### How much does Amplitude cost after the free plan?

Plus costs nothing for the first 2 million events, $94 a month at 3 million and $281 at 5 million. Paying yearly takes about 20% off.

### What's the difference between Amplitude Free and Plus?

Plus removes the 10-chart limit and adds 20 saved user groups, heatmaps, alerts, formulas and a second year of data. Both include 2 million events at no charge. Plus needs a card.

### Does Amplitude publish its Growth price?

No, you have to ask for a quote. Qualifying startups can get a year of it free.

Before you choose a plan, find the one action in your product that people repeat most. Work out how many times it happens in a month. If that number alone is over a million, change how you track it first, and choose the plan second.
