---
title: PulseARR vs Umami: Hosted or Self-Hosted? (2027)
description: Umami is free to host yourself. PulseARR adds MRR by channel with no server to run. Here's what each costs and when Umami is the better choice.
publish: 2027-02-12T15:21:00-05:00
---

Umami is free to run on your own server, and for plenty of websites it's all you'll ever need. PulseARR costs money once you're past the free part, and there's no version you can host. So why would anyone choose it?

For one reason: you sell subscriptions through Stripe, and you want to see which channel your monthly recurring revenue came from. If that isn't you, take Umami with our blessing.

PulseARR is ours, so read this with that in mind. We've kept a section for the things Umami does better, and it's longer than the one for us. Prices and features were checked on January 1, 2027.

## The short comparison

| | PulseARR | Umami |
|---|---|---|
| Made for | SaaS companies on Stripe | Nearly any website or app |
| Host it yourself | No | Yes, free, MIT license |
| Free hosted option | First 2,500 events in total | 100,000 events every month |
| First paid plan | $9 a month for 10,000 events | $20 a month for 1 million events |
| Stripe | Connects on every plan, including free | Imports on Pro and Business cloud |
| What it does with payments | Turns them into MRR, churn and retention | Lists payments and refunds |
| Who gets the credit | The customer's first visit | The latest visit in the 90 days before payment |
| Cookies | A few first-party ones | None |
| Funnels, replays, heatmaps | No | Yes |
| Websites | 20 on the paid plan | 20 on Pro, no limit self-hosted |

## Hosted or self-hosted: what the choice involves

Hosting Umami takes a small server, Docker and PostgreSQL, a common free database. If you've done that sort of thing before, it's an evening's work. If you haven't, it's a good first project, provided you can live without your stats for a day when something goes wrong.

What people forget is the months after. Here's a plain estimate for a small company:

| | Umami on your server | Umami Pro | PulseARR |
|---|---|---|---|
| Server or plan, 100,000 events | $12 | $20 | $19 |
| Upkeep, half an hour a month at $50 an hour | $25 | $0 | $0 |
| Monthly total | $37 | $20 | $19 |

The server is a 2 GB machine at [DigitalOcean's listed $12](https://www.digitalocean.com/pricing/droplets). The half hour is our guess for updates and checking a backup, so swap in your own. If you already run a server for something else and enjoy it, your real cost is close to zero, and that's a fair reason to pick Umami.

Having a server also gives you something a price table can't show. The visitor data never leaves your machine. If a customer contract demands that, neither PulseARR nor any other hosted tool will do.

## The same customer, seen by both

Here's a made-up example. Maya finds your app through a ChatGPT answer on March 3. She reads two pages and leaves. On March 20 she searches your name on Google, starts a 14-day trial, and on April 3 Stripe charges her $588 for a year.

**In Umami,** with the Stripe import switched on, you'd see a $588 payment on April 3. If you've passed Maya's ID to Stripe, the payment links to her latest visit in the previous 90 days. That's her most recent session, perhaps one where she typed your address directly.

**In PulseARR,** you'd see $49 of new MRR, because a yearly plan is divided by 12. The credit goes to ChatGPT, her first visit. Her customer page shows the path from that first page to the payment. If she cancels next year, the $49 shows up as churned MRR under ChatGPT too.

Both are correct. They answer different questions. Umami tells you what was happening around the sale, and PulseARR tells you how you were found.

Now imagine 40 customers instead of one. Adding up payments favors whichever channel happened to bring yearly buyers this month. Adding up MRR puts monthly and yearly customers on the same scale, so you can compare channels without doing it in a spreadsheet.

![New MRR by channel in the PulseARR demo](images/pulsearr-channels.webp)

## How much setup each one needs for revenue

Counting visitors takes one script in either tool. Connecting the money is where they differ.

With PulseARR, you connect Stripe with read-only access and it brings in your history, so MRR and churn are there from day one. To tie a customer to a visit, you either pass the visitor's ID when you create the checkout, or tell the script who signed in. If the email at checkout matches the signed-in visitor, that works too. Customers from before you installed it are marked Unknown, since nobody recorded their first visit.

With Umami, you need the Pro cloud plan. You create a restricted key in Stripe, and it [checks for payments every hour](https://docs.umami.is/docs/cloud/payment-providers). It imports what's paid after you connect. To tie payments to visits, you call `umami.identify()` with your user's ID and add the same ID to the payment as `umami_distinct_id`.

The code is about the same amount of work. Our guide to [adding visitor IDs to Stripe Checkout](#stripe-checkout-metadata) covers the general idea, and it helps with any tool.

If you host Umami yourself, the Stripe import isn't available. You can still send an amount with an event:

```js
umami.track('subscribed', { revenue: 49, currency: 'USD' })
```

That records the first payment. It won't know about the renewal in month two or the refund in month three.

## Where Umami is better

There's a lot here, and it's worth reading slowly.

- **Price for a busy site.** One million events cost $20 a month on Umami Pro and $69 with PulseARR. If you have a popular free tool or blog, that difference adds up to $588 a year.
- **A free plan that refills.** Umami's 100,000 events come back every month. Ours are 2,500 in total, enough to try it and not enough to live on.
- **Watching what people do.** Funnels, journeys, retention, recordings and heatmaps are all there. PulseARR has paths for each visitor and goals, and stops there.
- **Cookies.** Umami doesn't use any. PulseARR uses a few of its own so it can remember a first visit for months, and that may mean asking for consent, depending on where your visitors live.
- **Payment tools.** Umami imports from Paddle, Lemon Squeezy, Dodo, Polar and WooCommerce as well. We only work with Stripe.
- **Ad costs.** Umami Pro can import what you spent on Google Ads. We can't.
- **Openness.** You can read Umami's code and change it.

![Umami's traffic overview](images/umami.webp)

## Where PulseARR is better

- **MRR, counted properly.** Yearly plans become monthly amounts, coupons lower the figure, trials count as zero until they pay, and the result is checked against Stripe every night.
- **Which customers stay.** Churn, retention and lifetime value are split by channel. A source that brings 20 sign-ups who all leave by June looks as weak as it is.
- **First visit that lasts.** Umami's visitor code changes every month unless you identify people. Our cookie can connect a February visit to an April payment.
- **Live money.** The feed shows new customers, upgrades, failed payments and cancellations with the reason given in Stripe.

## Can you use both?

Yes, and it can be a good setup. Keep Umami on your blog or docs, where traffic is heavy and nobody pays directly. Put PulseARR on the marketing site and the app, where a visit can turn into a subscription. You'd pay for fewer PulseARR events, and you'd keep the funnels.

There's a catch to think through first. A customer who starts on the blog needs PulseARR's script there too, or the blog won't get its credit. If your blog is how people find you, install it everywhere and accept the higher count.

## Which should you choose?

Go with Umami if you want to host it, if you aren't on Stripe, if you mostly care about traffic, or if the budget is zero.

Go with PulseARR if you have paying subscribers on Stripe and you're about to decide where to spend next month's time or ad money. Before you have customers, there's little for it to show you, so Umami's free plan is the better start. You can read more in our [Umami review](#umami-analytics-review).

## FAQs

### Is PulseARR open source?

No. It's a hosted product and the code isn't public. If open code matters to you, have a look at [open source web analytics tools](#best-open-source-web-analytics-tools), where Umami is the first pick.

### Can Umami calculate MRR?

Its docs describe imported payments and refunds, and they don't describe MRR or churn. You could work out MRR yourself from an export.

### Will the two show the same number of visitors?

Probably not. PulseARR recognizes a returning browser with a cookie, and Umami uses a code that changes monthly. Blocked scripts and declined consent affect them differently too. Pageviews should be close.

### Do I need a developer for either one?

For visitor counts, no. To host Umami or to link payments to visits, you'll want someone comfortable with code, or an AI coding agent. PulseARR has a ready-made prompt you can hand to one.

## Look before you install

Both let you look around without an account, so you can settle this in ten minutes. Umami shares [its own website's stats](https://eu.umami.is/share/LGazGOecbDtaIwDr/umami.is) in public. In [our demo](https://app.pulsearr.com/demo), open Channels and find the row where a small source beats a big one. Then think about whether you'd act on a table like that. If the answer's no, save your money and go with Umami.
