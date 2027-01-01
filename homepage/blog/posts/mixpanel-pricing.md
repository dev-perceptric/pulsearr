---
title: Mixpanel Pricing Explained (2027)
description: Mixpanel is free for 1 million events a month, and Growth adds a second million. See every price step, a worked example and how to keep events down.
publish: 2027-02-01T15:42:00-05:00
---

**$94 per million.** That's the number to remember about Mixpanel. Your first 1 million events a month are free, or the first 2 million once you add a card, and after that each extra million costs roughly $94 with monthly billing.

So the real question isn't what Mixpanel charges. It's how many events you'll send, and that depends on a couple of settings most people never think about. We'll count them together for a made-up company, and you can swap in your own numbers.

We make PulseARR, which overlaps with Mixpanel on website traffic, and there's a short note about that further down. Prices and features were checked on January 1, 2027 on [Mixpanel's pricing page](https://mixpanel.com/pricing/) and in its [billing guide](https://docs.mixpanel.com/docs/pricing).

## The three plans

| | Free | Growth | Enterprise |
|---|---|---|---|
| Price | $0, no card | $0 for 2 million events, then by usage | Ask for a quote |
| Events a month | 1 million | Up to 70 million | Custom |
| Session recordings a month | 10,000 | 25,000 | Custom |
| Teammates and saved reports | Unlimited | Unlimited | Unlimited |
| Save groups of users (cohorts) | No | Yes | Yes |
| Credit shared between several visits | No | Yes | Yes |
| Alerts | No | 5 for each project | More |
| Company sign-in (SAML) | No | Yes | Yes |
| Spots unusual changes for you | No | No | Yes |

An event is one thing one person did, such as opening a report. Unlimited teammates is a real kindness here, because plenty of analytics tools charge for each person who wants to look.

## What Growth costs at each step

| Events a month | Monthly billing | Yearly billing, per month |
|---|---|---|
| 2 million | $0 | $0 |
| 2.5 million | $50 | Monthly only |
| 3 million | $94 | $75 |
| 5 million | $281 | $225 |
| 10 million | $720 | $576 |
| 15 million | $1,170 | $936 |
| 20 million | $1,575 | $1,260 |

The volume discount is small. Going from 2 to 3 million costs $94, and between 10 and 20 million you still pay about $86 for each extra million. So twice the events means a bit more than twice the bill, since only the first 2 million are free.

Notice something else. Growth at 2 million events costs the same as Free at 1 million: nothing. You do have to add a card, and we'll come to why that matters in a moment.

## A worked example

Fernbill is a made-up invoicing app with 4,000 active users a month and a website that gets 50,000 visits.

**First, the events they planned.** The team picked 12 actions worth tracking, such as "created an invoice." Each user does about 60 of them in a month. That's 4,000 × 60 = 240,000. The website adds 3 page views a visit, which is 150,000.

Total: **390,000 events. Free plan, with lots of room.**

**Then someone turns on autocapture.** Autocapture records clicks, scrolls and form changes without any code. It sounds like a free bonus. Each active user comes back 12 times a month, and each visit creates around 40 extra events. So that's 4,000 × 12 × 40 = 1,920,000.

New total: **2,310,000 events. They'd need the 2.5 million step, at $50 a month.**

Nothing about the business changed. One line of setup code took the bill from $0 to $50, and if Fernbill doubles in size, its 4.62 million events would need the 5 million step at $281. Without autocapture, the doubled company would send 780,000 events and still pay nothing.

Autocapture can be worth it. It's off until you [switch it on](https://docs.mixpanel.com/docs/tracking-methods/autocapture), and you can choose which kinds of action it records. Page views and clicks are useful for most teams. Scrolls and input changes rarely are, so those are good ones to leave out.

## What counts as an event, and what doesn't

- **Counts:** every action you track, page views, and everything autocapture collects.
- **Counts:** old data. If you import last year's history, it's [billed in the month it arrives](https://docs.mixpanel.com/docs/pricing).
- **Doesn't count:** telling Mixpanel who a person is, or updating their profile.

That last point can save you money. "Changed plan to Pro" can often be a detail on the person's profile, and it doesn't need to be sent with its own event every day.

## What happens if you go over

This part deserves your attention, because both answers can sting.

**On Free,** Mixpanel keeps collecting and stops letting you run reports. The pause lasts until you upgrade to Growth. Your data is safe, and your Monday meeting isn't.

**On Growth,** the extra events are charged at the start of the next month, at your plan's price per event. You can't set a ceiling. Mixpanel sends alerts as you reach 85% and 100%, and then it's up to you.

So imagine a loop in your code that sends the same event 5 million times overnight. On Free, you'd lose your reports. On Growth, you'd get a bill of around $300. If nobody reads the alerts, that's an expensive bug. Point them at a channel people check, and add a limit in your own code for events that can repeat.

## Extras that cost more

**Group analytics.** By default, Mixpanel counts people. If you sell to companies, you'll soon want "how many accounts used this?", and that's a paid add-on for Growth and Enterprise. The price isn't public, so ask before you commit. It also [doesn't work backwards](https://docs.mixpanel.com/docs/data-structure/group-analytics), so it only covers events you tag with a company from then on.

**Data pipelines.** Sending raw events to your own data warehouse is another add-on.

**Recordings for longer.** Session recordings last 30 days. Keeping them for longer is for Enterprise customers who buy the add-on.

## Discounts worth asking for

**Startup program.** Companies less than five years old with up to $8 million raised can [apply](https://mixpanel.com/startups/) for a free first year. The allowance is 1 billion events, so you won't run into it. Just don't let it teach you bad habits. Track as if you'd pay next year, because you will.

**Yearly billing.** It takes about 20% off. Wait until you've had three steady months, since a yearly plan chosen too early often has the wrong size.

## Four ways to send fewer events

1. **Track decisions, and skip movement.** "Exported a report" tells you something. "Moved the mouse over a chart" doesn't.
2. **Join small steps together.** Five events for five form fields can be one event called "finished the form," with a detail for how long it took.
3. **Leave out your own team.** Ten people testing all day can make more events than 200 customers.
4. **Review the list every quarter.** Sort your events by volume. If nobody has opened a report with the top one in three months, stop sending it.

## Is it worth it?

If you'll use funnels and retention every week, yes. The free plan is generous, and $94 for 3 million events is fair for what you get. The [full Mixpanel review](#mixpanel-review) goes through who it suits. Amplitude charges the same for most sizes and gives you 2 million free events without a card, so [compare the two](#mixpanel-vs-amplitude) before you decide.

If you mostly want to know which marketing brings in subscribers, you may not need event pricing at this size at all. PulseARR counts page views, goals and sign-ins, and shows new Stripe revenue next to each channel for $19 a month at 100,000 events. It won't show you funnels or what people click inside the product, and that's where Mixpanel earns its money.

## FAQs

### Is Mixpanel free?

Yes, for up to 1 million events and 10,000 recordings a month. You don't need a card, and teammates are unlimited. The main limit in daily use is that you can't save groups of users.

### How much does Mixpanel cost for a startup?

Many pay nothing. A product with 4,000 active users who each do 60 tracked actions sends 240,000 events, about a quarter of the free plan. At 5 million events you'd pay $281 a month.

### Does Mixpanel charge per seat?

No. Every plan includes unlimited teammates, so you can invite the whole company.

### Can I set a spending limit in Mixpanel?

Not today. Its billing guide says limits aren't possible and suggests alerts instead. If a firm limit matters to you, PostHog has one, and our guide to [PostHog pricing](#posthog-pricing) explains how it works.

Here's a ten-minute job that'll tell you your price. List the actions you'd track, guess how often one active user does each in a month, add them up, and multiply by your active users. If the answer is under a million, sign up and stop worrying about it. And if your list turns out to be mostly website visits, [look at our live demo](https://app.pulsearr.com/demo) first.
