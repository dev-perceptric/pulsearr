---
title: Simple Analytics Review (2027)
description: A tour of Simple Analytics using its public dashboard: how it counts visits without tracking anyone, what's missing, and who should pay for it.
publish: 2027-02-28T07:18:00-05:00
---

Simple Analytics publishes its own website stats for anyone to see. So for this review, let's do something a bit different. We'll walk through that public dashboard together, and you can [open it in another tab](https://dashboard.simpleanalytics.com/simpleanalytics.com) and press things as we go.

If you only have a minute, here's our view. Simple Analytics is a lovely, strict, private traffic counter. It's ideal for one person who wants clear numbers and a clean conscience. It isn't built for teams on a budget, or for anyone who needs to connect visits to revenue.

We make PulseARR, which does connect visits to revenue, so we notice that kind of gap quickly. This review is based on the public dashboard, the documentation and the pricing page, checked on January 1, 2027. We haven't installed it on a site of our own.

## What you see first

![The public dashboard for simpleanalytics.com](images/simple-analytics.webp)

Four figures run along the top: visits, pageviews, time on page and live pageviews. When we looked, the site had about 16,000 visits and 20,000 pageviews in 30 days.

Notice what isn't there. Nothing says "unique visitors". Most tools put that first, and Simple Analytics leaves it out because it refuses to guess whether two visits came from the same person.

Below the chart are short lists of referrers, pages, countries, devices and browsers. The biggest referrer on the day we visited was "(no referrer)", with about 10,000 of the 16,000 visits. That's people who typed the address, used a bookmark, or came from an app that doesn't say where it is. Every analytics tool has that line in some form, and it's good to see it isn't hidden.

If you press "google" in the list, everything else on the page narrows to visits from Google. That one habit answers most everyday questions.

## Goals, and how to read them

![The goals page on Simple Analytics' public dashboard](images/simple-analytics-goals.webp)

The Goals tab shows small cards, each with a chart and a number. You make one by saving a filter, such as "visits from the US" or "traffic to the blog". You can also add steps, for example the home page and then the pricing page.

Steps come with a catch, and the company [explains it in its docs](https://docs.simpleanalytics.com/mcp): each step is counted separately. So if 500 people see the home page and 120 see the pricing page, you know those two numbers. You don't know that the 120 were among the 500. Treat the steps as a comparison, and don't treat them as proof that someone walked from one to the next.

## How it counts a visit

This is the most interesting thing about Simple Analytics, so it deserves its own section.

Tools that avoid cookies usually mix your IP address and browser details into a temporary code. Simple Analytics doesn't do that. It [looks only at where the page view came from](https://docs.simpleanalytics.com/explained/unique-visits). Came from another site, or from nowhere? That's a new visit. Came from one of your own pages? That's the same visit, carrying on.

The country comes from the time zone on the visitor's device, because reading the IP address would be one step too far.

There are some side effects, and you'd want to know them:

- A person who visits every day for a month is 30 visits.
- There's no city or region.
- You can't tell new visitors from returning ones.

If you run a news site or a charity, you may not miss any of that. If you run a store, you'd feel it in the first week.

## What we like

**It means what it says.** Many companies say they respect privacy and then list exceptions. Here the [page about what's collected](https://docs.simpleanalytics.com/metrics) is plain and detailed, down to why a setting exists.

**The free plan is relaxed.** You get five websites with unlimited pageviews, within fair use. You show a badge and keep 30 days of history in return.

**AI access isn't an upsell.** Every plan, including the free one, can connect to Claude or ChatGPT. It can do more than read, too: you can ask it to add a website, set up events or pin a note to the chart.

**Small touches.** It can show a little picture of each website that links to you. You can mark a launch on the chart. It warns you if your script goes missing, which has saved many a site owner from a blank month.

**Gentle pricing for traffic.** A million pageviews is $60, and your price follows a three-month average.

## What could be better

**Each person costs $20 a month.** The paid plan includes one user. For a team of four at 100,000 pageviews, that's $80, next to $15 at Fathom with no limit on people.

**Useful extras sit in Enterprise.** Custom views, blocking your office's IP range, bypassing ad blockers and the export API are all listed there, and the price isn't public. In several rival tools those are ordinary features.

**No revenue.** You can count purchases as an event. You can't see how much they were worth by source on a ready-made report.

**30 days goes by fast.** On the free plan, older data is deleted for good. If you might want to compare one year with the next, it's better to start paying early.

## What it costs

| Plan | Price | Good for |
|---|---|---|
| Free | $0 | 5 hobby sites, 30 days of history |
| Simple | $20 for 100,000 pageviews | One person, 10 sites, 3 years of history |
| Simple | $60 for 1 million pageviews | A busy site with one owner |
| Enterprise | Custom | Large organizations |

Add $20 a month for each extra user. There's a 14-day trial with no card. The [pricing page](https://www.simpleanalytics.com/pricing) has a slider, and our [guide to Simple Analytics pricing](#simple-analytics-pricing) shows how the average works and what teams pay.

## Who it's right for

Imagine three people reading this review. They're invented, and you might recognize one.

**Hanna writes about hiking.** She wants to know which trail guides are popular. The free plan is perfect, and she'll probably never pay.

**Dev runs the website for a city museum.** His director wants visitor numbers without a cookie banner. Simple Analytics is a strong choice, and "we don't identify anyone" is an easy sentence for him to put in a policy.

**Rosa sells a $25 a month app.** She has 200 customers and wonders whether her podcast sponsorship works. Simple Analytics will show her how many people used the podcast's link. It can't show her that 14 of them became subscribers worth $350 a month and that 11 are still paying. She needs something that reads her billing.

If you're Rosa, that's the kind of question PulseARR was made for, on Stripe at least. [Our comparison of the two](#pulsearr-vs-simple-analytics) is clear about what you'd be giving up in privacy terms to get it.

## Verdict

Simple Analytics has picked a principle and built a pleasant product around it. We admire that. It's an easy recommendation for solo site owners, public bodies and anyone who'd rather know less about their visitors.

Teams should price it with care, and businesses that need to follow the money should look elsewhere. Its closest neighbor is Plausible, which has more reports and cheaper logins. We've compared them in [Simple Analytics vs Plausible](#simple-analytics-vs-plausible).

## FAQs

### Is Simple Analytics trustworthy?

It publishes its own traffic, explains what it collects in detail, and is a Dutch company that stores website data in the EU. Its site lists customers such as Michelin and GOV.UK.

### Does Simple Analytics use cookies?

No. It doesn't use cookies, local storage or fingerprinting, and it doesn't save IP addresses.

### Can it replace Google Analytics?

For traffic reports, yes. You'd lose detailed explorations, audiences and the connection to Google Ads. The company itself suggests larger organizations run both, so they can see what Google Analytics misses.

### Is Simple Analytics open source?

It doesn't describe itself as open source, and there's no self-hosted version on its pricing page. Plausible, Umami and Matomo all have one.

### Does it show unique visitors?

No, it shows visits. If "how many different people?" is a question your boss asks every month, you'll want a tool that estimates it.

## Have a go yourself

Go back to that [public dashboard](https://dashboard.simpleanalytics.com/simpleanalytics.com) and try one thing: press a referrer, then a page, and watch the other lists change. If that's all you need from analytics, you've found your tool, and the free plan is waiting.

If you kept wondering what those visitors were worth, the [PulseARR demo](https://app.pulsearr.com/demo) works the same way, with new MRR beside each row.
