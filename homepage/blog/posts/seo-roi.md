---
title: How to Measure SEO by Revenue, Not Rankings
description: Turn search visits into an ROI figure you can defend. Learn how to match Google visitors to paying customers, count your costs, and judge a page fairly.
publish: 2027-01-26T10:15:00-05:00
---

SEO return on investment is the money your search visitors bring in, minus what you spent to get them, divided by what you spent. If you put $6,000 into content and it earns $15,000, your ROI is 150%.

The formula takes ten seconds. Finding the $15,000 is the part that trips everyone up, because rankings live in one tool, visits in another, and payments in a third. This guide joins them up, one step at a time, and works through a full example at the end.

One note before we start: we built PulseARR, which matches first visits to Stripe payments, so a step in here is our daily work. We'll show you the spreadsheet way as well.

## Why rankings are a poor scorecard

A ranking is a means to an end. It tells you that a page could be seen. Whether anyone clicked, liked what they found, and paid you is a separate matter.

Take two made-up pages from a company that sells invoicing software:

| Page | Position | Visitors a month | New customers a month |
|---|---|---|---|
| "What is an invoice?" | 2 | 9,000 | 1 |
| "Invoicing software for plumbers" | 7 | 140 | 4 |

A rankings report puts the first page at the top and suggests you fix the second. A revenue report would have you writing one for electricians by Friday.

Rankings do have a job. They're an early sign, since a new page climbs long before it earns. So keep an eye on them to see whether the work is *moving*, and use revenue to decide whether it was *worth it*.

## Step 1: count the people Google brings

You'll want two free sources for this.

**Google Search Console** shows what happened before the click: which searches you appeared for, how often, and [how many people clicked](https://support.google.com/webmasters/answer/7576553?hl=en). It doesn't know what happened next.

**Your analytics tool** shows the visit. Look for the channel named Organic Search, which means unpaid results. These two numbers won't match exactly. One counts clicks and the other counts visitors or sessions, and that's fine. Choose one for your calculations and stay with it.

### Take out people who already knew your name

Someone who searches for "acme login" or "acme pricing" found you some other way, perhaps through a friend or a podcast. Google was only the door. Counting them as an SEO win is flattering and a bit generous.

Search Console has a [filter for branded and non-branded searches](https://support.google.com/webmasters/answer/17011259?hl=en), though smaller sites may not see it. If you don't, make your own filter for queries that don't contain your name.

You can't separate the *customers* this neatly, because Google doesn't tell your website what each person typed. A workable stand-in is the page they landed on. People who search for your brand mostly arrive on your homepage or login page, and people who were searching for an answer mostly arrive on articles and feature pages. So for a stricter SEO figure, count only the customers whose first page was something other than your homepage.

## Step 2: match those visitors to paying customers

Here's where the revenue comes in. For every customer, you want to know: was their *first* visit from Google?

It has to be the first one. SEO usually does its work at the beginning. Somebody finds your article, reads it, leaves, and comes back two weeks later by typing your address. If you only look at the visit before they paid, that customer says "direct" and your article gets nothing.

There are a few ways to get this:

| Way | What it takes | How good it is |
|---|---|---|
| Ask at sign-up | One question on a form | Covers everyone who answers, and memory is fuzzy |
| Save the first source with each account | A little code, once | Good, until someone changes device |
| Use a tool that matches visits to payments | A script and a billing connection | Good, and it keeps up with cancellations |

For the second one, we've published [the code for saving a sign-up source](#track-signup-source). For the third, PulseARR reads Stripe and shows new customers and new MRR next to Google, and then next to each first page. MRR is monthly recurring revenue, the amount your subscriptions bring in per month. That "First pages" view is the useful one here, as it gives you the plumbers table above using your own pages.

What PulseARR can't show is which search term a customer used. It doesn't connect to Search Console. For that, you'd look up the page in Search Console and see which searches it gets.

## Step 3: add up what SEO really costs

People often write "$0" here because nobody paid for ads. Try this list instead, for the same period as your revenue:

- Your own hours, at a rate you'd pay someone else
- Writers, editors and designers
- Any agency or consultant
- Keyword and site-checking tools
- Developer time for speed or site fixes

Include your own hours, even if they feel free. If an article takes you 8 hours and your time is worth $60 an hour, it cost $480. Without that, every DIY project has an endless ROI, and you couldn't compare it with anything.

## Step 4: put a value on each customer

A subscription customer doesn't pay once. So "revenue from SEO" could mean their first month, or everything they'll ever pay. We suggest showing two figures:

1. **MRR today from customers who came through search.** It's real and it's now.
2. **Money expected over 12 months.** Multiply that MRR by 12, then reduce it for people who'll leave. If 3% cancel each month, a group of customers pays about 85% of a full year's worth.

Where does 85% come from? If everyone pays in month one and 3% leave each month, the twelve months add up to 10.2 months' worth of payments. That's 1 + 0.97 + 0.97² and so on, up to twelve terms. Divide 10.2 by 12 and you get 0.85.

You can also use lifetime value, the total a customer pays before leaving. It gives a bigger number, and it leans on a guess about years that haven't happened. Our article on [LTV by channel](#ltv-by-channel) explains when it's fair to use.

If you'd like the profit version of ROI, multiply revenue by your gross margin first. That's the share left after hosting, support and payment fees. For software it's often somewhere around 80%, and your accountant will know yours.

## A full example

This company is made up, and the sums are real.

- Over six months, it spent $9,000: $7,000 on writers, $600 on tools and $1,400 of the founder's time.
- Search visitors whose first page wasn't the homepage became 30 paying customers.
- They pay $40 a month each, so that's $1,200 of MRR.
- 12 months × $1,200 = $14,400. With 3% leaving each month, that's 0.85 × $14,400 = $12,240.
- Gross margin is 80%, so $9,792 is left.

**ROI = ($9,792 − $9,000) ÷ $9,000 = 8.8%.**

Hardly exciting. So was it a mistake? Look at what happens next. The articles are still there, and the 30 customers mostly are too. Say the company spends $1,000 to keep those pages fresh over the next six months and they bring another 30 customers. The same sum gives $9,792 back on $1,000.

That's the thing about SEO. The cost comes first and the return comes later, so measuring it at month three nearly always makes it look bad. Ads work the other way round: quick to start, and quiet the day you stop paying.

## How long should you wait?

It varies with your site and your competition, and nobody can promise you a date. Here's a way to judge a page without waiting a year:

| Age of the page | A good sign | What you'd do if it's missing |
|---|---|---|
| 1 to 2 months | It appears in Search Console with some impressions | Check that Google can find it, and link to it from other pages |
| 3 to 6 months | Clicks are growing | Compare it with the pages above you. Is yours a better answer? |
| 6 to 12 months | Somebody who landed there became a customer | Make the link between the topic and your product clearer |
| Over a year | It has paid back its cost | Merge it with a stronger page, or let it rest |

Pages that never bring customers directly can still be useful, for example by earning links or helping people trust you. Keep some of those on purpose. It only becomes a worry when it's all of them.

## What about AI answers?

Google's AI Overviews answer some questions right on the results page, so you may see your impressions hold up while clicks drop. Quick-definition articles tend to feel that most. It's another good reason to measure customers, since losing a thousand visitors who only wanted a definition may not change your revenue at all. ChatGPT and friends are a separate source, and you can [track those on their own](#track-chatgpt-traffic).

## FAQs

### What's a good ROI for SEO?

Anything above what you'd earn by spending the same money elsewhere. Compare it with your ads over the same 12 months, using the same formula. A percentage from someone else's industry won't help you much, as their prices and margins aren't yours.

### Can I measure SEO ROI in Google Analytics?

Partly. GA4 shows organic visitors and how many signed up. For subscription revenue, including renewals and cancellations, you'd have to send that data in yourself or use another tool beside it.

### Should I give SEO credit if the customer came back through an ad?

With first-visit credit, yes, search gets it all. That's a choice, and it's a reasonable one when you want to know what introduces people to you. If you'd like to see credit shared, have a look at [first-touch and last-touch attribution](#first-touch-vs-last-touch-attribution).

### How often should I check?

Once a month for visits and customers, and once a quarter for ROI. Any more often and you'll be reacting to noise.

## Try it on five pages

Pick your five most visited pages from Google and write down how many customers started on each. Nearly everyone finds a surprise in that list, and it usually tells you what to write next. If you bill with Stripe and would like the customer column filled in for you, [PulseARR's live demo](https://app.pulsearr.com/demo) has a First pages tab you can explore without an account.
