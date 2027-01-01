---
title: PulseARR vs Simple Analytics (2027)
description: Simple Analytics counts visits without identifying anyone. PulseARR follows a customer's path to payment. See what each can tell you and what it costs.
publish: 2027-02-08T17:44:00-05:00
---

These two tools disagree about what a visitor is, and nearly everything else follows from that.

To Simple Analytics, a visitor is none of your business. It counts visits, and it goes out of its way not to know whether two of them came from the same person. To PulseARR, a visitor is someone who might become a customer, so it remembers their path from the first page to the first payment.

**If you want traffic numbers with as little tracking as possible, Simple Analytics is the one to choose. If you sell subscriptions through Stripe and need to know where paying customers come from, PulseARR is.** It's our product, so you'd expect us to say the second part. We mean the first part as well. Prices and features come from both companies' websites and docs, checked on January 1, 2027.

## Compare them quickly

| | PulseARR | Simple Analytics |
|---|---|---|
| Free plan | 2,500 events in total, 1 website | Unlimited pageviews, 5 websites, 30 days of history |
| First paid price | $9 for 10,000 events | $20 for 100,000 pageviews |
| At 100,000 | $19 | $20 |
| At 1 million | $69 | $60 |
| Each extra person | Included | $20 a month |
| Websites on the paid plan | Up to 20 | 10 |
| History | 13 months | 3 years |
| Cookies | A few first-party ones | None |
| Counts | People, visits and customers | Visits and pageviews |
| Revenue and MRR | Read from Stripe | Not on its feature list |
| Goals | Yes | Yes, with steps |
| AI access by MCP | Yes | Yes, on every plan |
| Hosting | Hosted only | Hosted only, in the EU |

## How Simple Analytics counts without knowing anyone

![Simple Analytics shares its own stats in public](images/simple-analytics.webp)

Most private analytics tools make a temporary code for each visitor. Simple Analytics thinks even that goes too far. It [looks at the referrer](https://docs.simpleanalytics.com/explained/unique-visits), which is the page a person came from. If they arrived from another website, or from nowhere in particular, that's a new visit. If they came from one of your own pages, they're continuing one.

It doesn't save IP addresses, even in scrambled form. It works out the country from the time zone on the device, so it can't tell you the city.

This is about as light as website analytics gets, and there's something admirable about it. The cost is that there are no "unique visitors" in the reports. Someone who visits ten times is ten visits, and nobody can say otherwise, including you.

## How PulseARR follows a path to payment

![One list of visitors, with names for people who signed in, in the PulseARR live demo](images/pulsearr-visitors.webp)

PulseARR uses first-party cookies to recognize someone who comes back. At first you only see a made-up name. If they sign up or pay, and you've added one line of code, their real name takes its place and the earlier visits are still there.

When a payment reaches Stripe, PulseARR looks up the first visit and gives that source the credit. Then it keeps watching. If the customer upgrades or cancels, you'll see that too.

We think that's worth doing for a business with subscribers. It's also personal data, and you'd be responsible for it. Your privacy policy should mention it, and you may need to ask for consent first. Someone who picks Simple Analytics gets to skip a lot of that.

## The same launch, in two reports

Here's an invented example. You release a feature, post about it in three places, and check back after a month.

**Simple Analytics shows you:**

| Source | Visits | Trial sign-ups |
|---|---|---|
| Hacker News | 4,800 | 24 |
| Your newsletter | 900 | 18 |
| A guest post | 350 | 7 |

**PulseARR shows you:**

| Source | Visitors | Customers | New MRR |
|---|---|---|---|
| Hacker News | 4,100 | 3 | $87 |
| Your newsletter | 520 | 9 | $441 |
| A guest post | 310 | 5 | $395 |

The first table is useful. It says your launch reached people, and Hacker News led on both counts. If your goal was attention, you can celebrate and move on.

The second table gives you a plan. The guest post brought 310 people and $395 a month, which is about $1.27 for each visitor. Hacker News brought about 2 cents for each one. You'd write another guest post.

Notice that the visit numbers differ as well. The newsletter has 900 visits and 520 visitors, because subscribers tend to come back.

## What you'd pay

For one person with one site, they're a dollar apart at 100,000. Bring in colleagues and the picture changes, since Simple Analytics adds $20 a month for each extra user.

| Team and traffic | PulseARR | Simple Analytics |
|---|---|---|
| 1 person, 5,000 a month | $9 | Free, with a badge and 30 days of history |
| 1 person, 100,000 | $19 | $20 |
| 4 people, 100,000 | $19 | $80 |
| 4 people, 1 million | $69 | $120 |

For a hobby site, Simple Analytics is the better deal by far, because you can't beat free and unlimited. For a team, we cost less. You can check [Simple Analytics' pricing](https://www.simpleanalytics.com/pricing) and [ours](https://pulsearr.com/pricing/) for today's numbers, and there's more detail on theirs in our [Simple Analytics pricing guide](#simple-analytics-pricing).

One thing to like about theirs is that your price follows a three-month average. A single big day won't push you straight into the next size.

## Choose Simple Analytics when

- You'd be uncomfortable explaining visitor profiles to your audience. Journalists, charities, health sites and public bodies often feel that way.
- You want numbers that don't depend on a consent banner.
- You have a few side projects and no budget.
- You want to keep more than 13 months of history.
- There's nothing to buy on your site.

## Choose PulseARR when

- You have a Stripe account with subscriptions in it, and it's growing.
- You're about to spend money or months on one channel, and you'd like evidence first.
- You want to know which customers left and where they'd come from.
- Several people on your team need to log in.

If you fall between the two, for example because you sell one-time products or use another payment tool, neither is ideal. DataFast handles more payment tools than we do, and our list of [Simple Analytics alternatives](#simple-analytics-alternatives) includes it along with several private counters.

## FAQs

### Does Simple Analytics track revenue?

It isn't on the list of plan features. You can record a purchase as an event and count how many happened. Adding up amounts or following subscriptions would be your own work.

### Does PulseARR need a cookie banner?

It depends on your visitors' location and your setup. PulseARR uses a few first-party cookies and can wait for consent before it starts. A privacy lawyer can tell you whether you need to ask.

### Can I use Simple Analytics and PulseARR together?

Yes, and they make a sensible pair. Use Simple Analytics as your full traffic count, since it doesn't depend on consent, and PulseARR for what happens between a visit and a payment.

### Which one has the better free plan?

For traffic alone, Simple Analytics. It's free for as long as you like with unlimited pageviews. PulseARR's free plan is a one-time 2,500 events, which is meant for seeing how it works on your site.

### Can both answer questions through ChatGPT or Claude?

Yes, both have an MCP server. Simple Analytics can answer traffic questions and set up events for you. PulseARR's is read-only and can also answer questions about MRR, churn and customers.

## Before you choose

Ask yourself whether you'd act differently if you knew who paid. If the answer is no, save yourself the effort and use Simple Analytics. Its [public dashboard](https://dashboard.simpleanalytics.com/simpleanalytics.com) is a good place to start.

If the answer is yes, try the [PulseARR demo](https://app.pulsearr.com/demo) and sort the channels by new MRR. It takes one press to see whether your assumptions about your own channels might need checking.
