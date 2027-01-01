---
title: Umami vs Plausible: Which Should You Pick? (2027)
description: Umami or Plausible? Self-hosting effort decides it for most people. See what each needs to run, what it costs and which features are held back.
publish: 2027-02-10T12:20:00-05:00
---

If you want to run analytics on your own server, pick Umami. If you want someone else to run it and you'd like the calmest possible report, pick Plausible. That settles it for most people, and the rest of this page is for the ones who are still wavering.

The reason is a bit surprising. Both are open source, and both can be self-hosted for free. Yet Umami gives self-hosters nearly everything, replays and heatmaps included, while Plausible's free edition leaves out funnels, journeys and ecommerce revenue. So the better deal flips depending on who owns the server.

We built PulseARR, another analytics tool, so we compete with both of these companies. It gets one short section near the end, for the one case it suits. Prices and features were checked on January 1, 2027, on each company's own website and docs.

## Side by side

| | Umami | Plausible |
|---|---|---|
| Free hosted plan | 100,000 events a month, 1 website | None, but a 30-day trial |
| First paid plan | $20 for 1 million events | $9 for 10,000 pageviews |
| License | MIT | AGPL |
| Databases when self-hosted | PostgreSQL | PostgreSQL and ClickHouse |
| Self-hosted funnels | Yes | No |
| Self-hosted replays and heatmaps | Yes | Not offered |
| Cookies | None | None |
| How long it knows a visitor | Up to a month by default | One day |
| Payments from Stripe | Imported on Pro cloud and up | Sent by you, on Business |
| Email reports | Cloud, Pro and up | Every plan |

## What self-hosting asks of you

This is where the two feel most different, so let's walk through it.

### Umami on your server

Umami is one app and one PostgreSQL database. Its [install guide](https://docs.umami.is/docs/install) uses Docker Compose, a tool that starts several programs together from one file. You copy the file, create a secret, and start it:

```
openssl rand -hex 32        # paste the result into APP_SECRET
docker compose up -d
```

Then you open port 3000 and sign in as `admin` with the password `umami`. Change that password before you do anything else, because everyone who has read the guide knows it too.

You still have two jobs. Umami doesn't set up HTTPS for you, so you'll need a web server in front of it, such as Caddy or Nginx. And you'll need a nightly copy of the database.

### Plausible on your server

Plausible calls its free version the [Community Edition](https://github.com/plausible/community-edition). It also uses Docker Compose, and it can fetch its own HTTPS certificate, which saves you the step that trips up many beginners with Umami.

The heavier part is ClickHouse, a database made for counting huge numbers of events. Plausible recommends 2 GB of memory, and the processor must support certain instructions (SSE 4.2 or NEON). Most modern servers do. A very old one in a cupboard may not.

Plausible releases this edition twice a year. New features reach paying customers first, and a few never arrive: [its own comparison](https://plausible.io/self-hosted-web-analytics) lists funnels, user journeys, ecommerce revenue goals and single sign-on as cloud only. Its bot filtering is also more basic.

### So which is less work?

On day one they're about even. Umami needs HTTPS added, and Plausible needs a little more server. Over a year, Umami is easier to live with because there's one common database to back up, and you can find a hundred guides to restoring PostgreSQL.

There's also the question of what you get for the trouble. With Umami, your free copy does more than its $20 plan does in some ways. With Plausible, your free copy does less than its $19 plan.

## What each one costs hosted

These are monthly prices, without a yearly discount. Umami counts events, and Plausible counts pageviews plus custom events.

| Monthly traffic | Umami | Plausible Starter | Plausible Growth | Plausible Business |
|---|---|---|---|---|
| 10,000 | $0 | $9 | $14 | $19 |
| 100,000 | $0, or $20 on Pro | $19 | $29 | $39 |
| 500,000 | $20 | $49 | $74 | $99 |
| 1,000,000 | $20 | $69 | $104 | $139 |
| 2,000,000 | $50 | $89 | $134 | $179 |

The $50 is $20 plus 1 million extra events at $0.00003 each, which is $30.

At 10,000 pageviews the comparison depends on what you need. Umami's free plan covers one site and 6 months of history. If you want last year's numbers, you'll pay one of them, and Plausible at $9 is the cheaper choice. Past 100,000 a month, Umami wins on price and the gap keeps growing.

There's one trap in the Umami column. Each [property you store with an event also counts](https://docs.umami.is/docs/cloud/usage). A shop that sends 20,000 "added to cart" events with four properties each uses 100,000 of its allowance, because every event becomes five.

Check [Umami's pricing](https://umami.is/pricing) and [Plausible's pricing](https://plausible.io/#pricing) before you decide, since both can change.

## The two dashboards

![Umami's traffic overview, filtered to visitors from Google](images/umami.webp)

Umami has a menu down the side. Besides the overview, you'll find events, sessions, funnels, journeys, retention, page speed and errors. Each is simple on its own. There are just a lot of them, and the list grows with every release.

![Plausible's public dashboard for its own website](images/plausible.webp)

Plausible puts nearly everything on one page and lets you click a source or country to filter the rest. You can't look up one visitor's story, because Plausible only works with totals. Some people miss that. Others are glad it isn't there.

A quick test is to imagine your least technical colleague opening each one. If they need to find an answer without you, Plausible has the edge. If you're the only person who'll look, Umami's extra screens cost you nothing.

## Privacy, and why the visitor counts differ

Neither sets cookies. Both make a scrambled code from details such as the IP address and browser, mixed with a secret value called a salt. What differs is how long the salt lasts.

Plausible [throws its salt away every 24 hours](https://plausible.io/data-policy). Umami changes its salt once a month by default, and self-hosters can pick a shorter time.

Picture a reader who visits on the 3rd, the 9th and the 20th. Umami would normally count one visitor for the month. Plausible would count three. Neither number is wrong, but it does mean Plausible's monthly visitors will often look higher, and its returning visitors can't be measured across days.

So don't compare the two totals when you're testing them together. Compare pageviews, which both count in the same way.

A monthly code also tells you more about one person than a daily one. If you have visitors in the EU or UK, ask a privacy lawyer how each fits the rules for you. "No cookies" is a good start, and it isn't the whole question.

## If you sell something

Umami recently took the lead here. Its Pro cloud plan can [import payments and refunds](https://docs.umami.is/docs/cloud/payment-providers) every hour from Stripe, Paddle, Lemon Squeezy, Dodo, Polar and WooCommerce. With a bit of code, a payment can be tied to the visit before it.

Plausible's revenue goals need Business, and you send the amount when the purchase happens on your site. Its [docs say](https://plausible.io/docs/ecommerce-revenue-tracking) that renewals and refunds can't be linked to a visit, and they suggest using your billing tool for MRR and churn.

MRR is monthly recurring revenue, the steady amount your subscriptions bring in. Neither tool reports it by channel. If that's the number you're after and you use Stripe, it's what our product was made for: [PulseARR compared with Umami](#pulsearr-vs-umami) explains how, along with the reasons you might stay with Umami anyway.

## Which one should you choose?

Choose **Umami** if:

- you have a server and someone who doesn't mind looking after it
- you want funnels, replays or heatmaps without paying
- you have a lot of traffic and a small budget
- you want to see visits one at a time

Choose **Plausible** if:

- you'd rather never think about servers
- several people need to read the report
- you want hosting by a European company on European servers
- you want weekly emails on the cheapest plan

If you picked Plausible only because you've heard Umami must be self-hosted, have another look. The Umami cloud exists, and it's free for one site.

## FAQs

### Is Umami really free?

The software is, for any use, under the MIT license. You'll pay for the server it runs on. The hosted Hobby plan is free as well, and it pauses collection when you pass 100,000 events in a month.

### Can I move from Plausible to Umami?

Yes. Umami lists imports from Plausible, Google Analytics and Matomo, and on the cloud its team handles the import for you. Old and new visitor counts won't line up, because the two define a visitor differently.

### Which script is smaller?

Both are only a few kilobytes, so neither will slow your site in a way people notice. Plausible lists its script at about 2.5 KB.

### Do Umami and Plausible show visitors from ChatGPT?

Yes, when the visit carries a referrer, which is the note a browser passes along about the previous site. Umami also added a separate report for AI traffic in December 2026.

## A sensible next step

Open [Plausible's public dashboard](https://plausible.io/plausible.io) and spend five minutes answering one question you have about your own site, such as "which page do people arrive on from Google?" Then make a free Umami account and add your site. By the weekend you'll know which one you went back to without being asked, and that's the one to keep. If neither fits, our [Plausible alternatives](#plausible-alternatives) cover more ground.
