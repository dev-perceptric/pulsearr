---
title: Simple Analytics Pricing Explained (2027)
description: Simple Analytics is free for hobby sites and from $20 a month after that. See each size, the cost of extra users, and how a busy month affects your bill.
publish: 2027-03-10T12:21:00-05:00
---

Simple Analytics has a free plan, a $20 plan, and one line in small type that can matter more than both: every extra person who needs a login adds $20 a month.

If you work alone, it's well priced and the free plan is one of the most relaxed around. If five of you want to log in, you'll pay $100 a month for the same traffic that costs one person $20. So before you look at pageviews, count your people.

This guide goes through each plan, shows what it costs at three traffic levels, and explains the slightly unusual way your usage is measured. We make PulseARR, which sells analytics too, so we've kept our own price to a single comparison. The figures come from [Simple Analytics' pricing page](https://www.simpleanalytics.com/pricing), checked on January 1, 2027.

## The plans

| | Free | Simple | Enterprise |
|---|---|---|---|
| Price | $0 | From $20 a month | Custom |
| Users | 1 | 1, then $20 each | Custom |
| Websites | 5 | 10 | Custom |
| History | 30 days | 3 years | Custom |
| Goals and events | No | Yes | Yes |
| Email reports | 1 | 3 | Custom |
| Stats API | No | Yes | Yes |
| Export API, custom views, ad-blocker bypass | No | No | Yes |
| Badge on your site | Required | No | No |

Enterprise is aimed at larger organizations that want to run it beside Google Analytics and compare the two, and the price comes after a call.

### What the Simple plan costs by traffic

| Monthly pageviews and events | Price |
|---|---|
| 100,000 | $20 |
| 250,000 | $30 |
| 500,000 | $40 |
| 1 million | $60 |
| 2.5 million | $120 |

These steps are gentle. Five times the traffic only doubles the price, which makes it one of the cheaper choices for a busy site with a single owner. Paying yearly gives you two months free.

## The cost of each extra person

![Simple Analytics shares its own stats in public](images/simple-analytics.webp)

Here's the same price list with more people added:

| Traffic | 1 person | 2 people | 3 people | 5 people |
|---|---|---|---|---|
| 100,000 | $20 | $40 | $60 | $100 |
| 500,000 | $40 | $60 | $80 | $120 |
| 1 million | $60 | $80 | $100 | $140 |

For a team of five at 100,000 pageviews, four-fifths of the bill is for people.

There are a few fair ways to keep that down:

- **Use email reports.** The Simple plan includes three. Someone who reads one page a week doesn't need to log in for it.
- **Embed a chart.** Simple Analytics lets you put live charts on a page, so you could add a few to an internal wiki.
- **Make the dashboard public.** Simple Analytics does this with its own stats. It works nicely if your traffic isn't a secret, and then anyone can look.

It's tempting to share one login. We'd avoid it, since nobody can tell who changed what, and you'd need to reset the password each time someone leaves.

## Three examples at 10,000, 100,000 and 1 million

**A cycling blog with 10,000 pageviews.** One person, no shop. The free plan covers it for **$0**. She'd start paying on the day she wants to compare this spring with last spring, because 30 days of history can't do that.

**A consultant with 100,000 pageviews across six sites.** He works alone and wants goals for his contact forms. That's the Simple plan at **$20**, and all six sites fit. He's the ideal customer for this price list.

**An online magazine with 1 million pageviews and four staff.** The traffic costs $60, and three more people cost another $60, for **$120 a month**. On Fathom the same traffic is $60 with everyone included. On Plausible's Business plan, it's $139.

Now picture a software company with the consultant's traffic and a team of four. It would pay $80. If that company sells subscriptions on Stripe, PulseARR would be $19 with all four people, and would show which channels bring subscribers. It's a different kind of tool, and it uses cookies, so [read how they compare](#pulsearr-vs-simple-analytics) before you decide on price alone.

## How your usage is counted

Most tools look at one month at a time. Simple Analytics takes the last 90 days, finds your daily average, and multiplies it by 30. Your price follows that.

This smooths things out, in both directions. Here's how it plays out for a made-up site that normally gets 80,000 pageviews a month and then has a launch that brings 260,000:

| | Pageviews that month | Three-month average | Size needed | Price |
|---|---|---|---|---|
| October | 80,000 | 80,000 | 100,000 | $20 |
| November (launch) | 260,000 | 140,000 | 250,000 | $30 |
| December | 80,000 | 140,000 | 250,000 | $30 |
| January | 80,000 | 140,000 | 250,000 | $30 |
| February | 80,000 | 80,000 | 100,000 | $20 |

So the launch costs you about $30 extra in total, spread over three months. With a tool that charges for the peak month alone, you might have jumped two sizes for one month. Here, the rise is smaller and lasts longer. On monthly billing it comes back down by itself.

Yearly plans work differently. You choose a limit up front. If your average goes over it, you'll get an email, then a second one four weeks later, and a week after that they raise your limit and charge the difference for the rest of your year. If you're expecting growth, it may be calmer to pay monthly until things settle.

Events are included in the count, along with pageviews.

## Is the free plan good enough?

For a personal site, a portfolio or a side project, yes. You can have five websites, there's no fixed limit on pageviews beyond fair use, and you can even connect it to Claude or ChatGPT, since the MCP connection [works on every plan](https://docs.simpleanalytics.com/mcp).

These are the three things that usually push people to pay:

1. **Your history disappears.** Data older than 30 days is deleted, and it can't be brought back by upgrading later. If you think you'll care about it next year, don't wait.
2. **There are no goals or events.** You'll see that people came, and you won't see whether they signed up.
3. **There's a badge.** That's fine on a hobby site and less welcome on a client's.

Every new account begins with 14 days of the paid features, without a card. After that you can settle on the free plan or start paying.

## How it compares on price

At 100,000 pageviews for one person, Simple Analytics is $20, Plausible starts at $19, Fathom is $15 and Umami is free for a single website. None of those gaps is big enough to decide it for you.

With three people, it's $60 for Simple Analytics, $29 for Plausible, and $15 for Fathom. That's where it's worth stopping to think about what you're getting for the difference. You can compare nine options in our [list of Simple Analytics alternatives](#simple-analytics-alternatives).

## FAQs

### How much does Simple Analytics cost?

It's free for up to 5 small websites with 30 days of history. Paid plans start at $20 a month for 100,000 pageviews, and go to $120 for 2.5 million.

### Does Simple Analytics charge per user?

Yes. The plan includes one user, and each additional one is $20 a month.

### Do I need a credit card for the free plan?

No. You can sign up, use the 14-day trial of the paid features, and move to the free plan without entering one.

### What happens if my traffic spikes?

One busy month raises your average by about a third of the extra traffic. That can put you in the next size for around three months, and monthly plans go back down automatically.

### Is there a discount for paying yearly?

Yes, you get two months free, so the $20 plan is $200 for the year.

## Your next step

Write down the number of people who'd open the dashboard at least once a week. If it's one, Simple Analytics is good value and the free plan is an easy way in. If it's three or more, get a second quote before you decide.

Our [Simple Analytics review](#simple-analytics-review) can help you judge the product itself. If you're part of a team selling subscriptions, you can see [what's in PulseARR's plan](https://pulsearr.com/pricing/) as that second quote.
