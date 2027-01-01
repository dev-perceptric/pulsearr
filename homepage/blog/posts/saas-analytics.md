---
title: How to Set Up Analytics for a New SaaS in One Afternoon
description: A timed checklist for setting up SaaS analytics in one afternoon, from the first script to the moment a real payment is matched to a marketing channel.
publish: 2027-01-13T19:25:00-05:00
---

**1:00 pm.** You have a product, a website, a Stripe account and no idea which of your efforts brings in customers.

**4:30 pm.** You have one page that says who came, from where, and who paid.

That's a realistic afternoon, and you don't need a data team for it. This checklist goes in order, because each step depends on the one before. If you only have an hour, do the first three and come back for the rest. They start collecting data right away, and lost weeks can't be recovered later.

## What you need before you start

- Access to your website's code, or to the place where your site builder accepts custom code
- Admin access to Stripe
- Someone who can change a few lines on your server, for two of the steps
- A notes file where you write down your decisions

## 1:00 Decide on five numbers (20 minutes)

Start here, without opening any tool. New teams often install three products and then look at whatever those products like to show. Choosing first keeps your setup small.

For a young SaaS, these five are usually plenty:

| Number | Question it answers | Where it comes from |
|---|---|---|
| Visitors by source | Are people finding us, and how? | Website analytics |
| Sign-ups | Do they like what they see? | Your database, or a goal |
| New paying customers | Do they find it worth paying for? | Stripe |
| New MRR by source | Which marketing should we do more of? | Both, joined together |
| Customers who left | Does it keep its promise? | Stripe |

MRR is monthly recurring revenue, the amount your subscriptions bring in each month. If you don't have customers yet, set up all five anyway. Two will read zero for a while, and that's a good thing to change.

## 1:20 Put the script on every page (30 minutes)

Pick one website analytics tool. If you can't decide, our [nine questions to ask](#how-to-choose-web-analytics-tool) will narrow it down in a few minutes, and most tools are free to start with.

Then add its script inside the `<head>` of your site. Two details cause most of the trouble:

**Separate parts of your site.** Your blog, help center and app are often built with different tools, and each has its own `<head>`. Add the script to all of them, or people will vanish as they move from one to another.

**Content Security Policy.** If your site has a list of allowed script addresses, add your analytics tool to it. Otherwise the browser blocks the script, and the only sign is a line in its console.

To check your work, open your site in a private window, right-click, choose "View page source", and search for the script's name. Then look for your own visit in the tool.

If you ask visitors about cookies, set the script to wait for their answer now. It's much harder to fix after the fact. Rules differ by country, and a lawyer can tell you which ones apply to you.

## 1:50 Leave yourself out (10 minutes)

On a small site, you are your own biggest fan. If you open your homepage 15 times a day, you can easily be a third of the traffic.

Most tools can ignore your browser or your network address. In PulseARR, you open any page of your site with `?pulsearr=ignore` at the end of the address. Do it on your phone too, and ask your co-founder to do the same. For Google's version, see [excluding your own visits](#exclude-internal-traffic-ga4).

## 2:00 Connect Stripe (20 minutes)

Now for the money. If your tool reads Stripe, connect it and choose read-only access if you have the option. That way the tool can look at your subscriptions and can't touch them.

Before you believe any total, compare it with Stripe's own. Small differences have ordinary causes: trials that count in one place and not the other, yearly plans, coupons. Our guide to [why MRR numbers differ](#stripe-mrr) lists them.

If you picked a tool without Stripe support, make a simple sheet instead with each new customer, their plan and the date. For your first 20 customers, that's entirely good enough.

## 2:20 Tell the tool who signed in (30 minutes)

Until now, every visitor is anonymous. When someone creates an account, your website can pass their ID and email to the analytics tool, so their visits and their payment can be connected.

In PulseARR it looks like this, and other tools have something similar:

```js
pulsearr("identify", {
  user_id: user.id,
  email: user.email,
  name: user.name
})
```

Run it right after sign-up, after sign-in, and when a page loads for someone who's already signed in. Use the permanent ID from your database, because emails change.

Check your tool's rules before you send names or emails. Google Analytics, for instance, [doesn't allow personal details](https://support.google.com/analytics/answer/6366371) such as email addresses.

## 2:50 Pass the visitor ID to checkout (40 minutes)

This is the trickiest step, and it gives you the most reliable match between a visit and a payment. Your server reads the visitor ID from a cookie and hands it to Stripe when a checkout starts.

It's about three lines of code, and we've written them out for Node, Next.js and Python in [passing a visitor ID to Stripe Checkout](#stripe-checkout-metadata). If you don't have anyone to do this today, skip it. Matching by email will catch a good share of your customers in the meantime.

## 3:30 Tag the links you already have (20 minutes)

Open every place where you link to yourself: your email signature, your newsletter template, your social profiles, your Product Hunt page. Add a UTM tag to each, which is a short label that says where the click came from.

Use lowercase, and write the names down as you go. Something like this is enough for day one:

| Place | Source | Medium |
|---|---|---|
| Newsletter | newsletter | email |
| Email signature | signature | email |
| X profile | x | social |
| LinkedIn profile | linkedin | social |
| Product Hunt page | producthunt | referral |

## 3:50 Ask one question (10 minutes)

Add "How did you first hear about us?" to your sign-up, as an optional text box. It covers what scripts can't see, such as podcasts and friends, and your first 50 answers will shape your marketing more than any chart.

## 4:00 Make one real purchase (30 minutes)

Testing the whole chain is the step people skip, and it's the one that saves you a month of missing data.

1. Open a private window. If you've excluded yourself there, use a phone on mobile data instead.
2. Visit your site through a tagged link, such as `yoursite.com/?utm_source=test&utm_medium=referral`.
3. Sign up with an address you haven't used before.
4. Buy your cheapest plan with a real card.
5. Look for yourself in the tool. You want to see one person with the source `test`, a sign-up and a payment.
6. Refund and cancel the subscription in Stripe.

If the payment shows up under "unknown" or "direct", go back to the two steps at 2:20 and 2:50. One of them is where the chain broke, and now you know on day one.

And that's it. Somebody you've never met can now find you, pay you, and appear in your report with the whole story attached.

## What to leave for later

It's tempting to keep going. These can wait, and your future self will thank you for the shorter list:

- **Funnels and heatmaps,** until you have at least a few hundred visitors a week to look at
- **Cohort tables,** until you have about 50 customers
- **Attribution models that split credit,** until you get around 50 new customers a month
- **A data warehouse,** until somebody asks a question the tools can't answer
- **A dashboard on the office TV,** until the office has a TV

## A ten-minute weekly routine

Setup is half the job. The other half is looking. Every Monday, ask the same three questions:

1. What was new MRR last week, and where did it come from?
2. Did any source change a lot, and do we know why?
3. Who left, and did they say anything?

Write the answers in two or three sentences and send them to your team, even if that's one other person. After two months, you'll have a written record of what you tried and what it did, and that's hard to rebuild from memory.

## FAQs

### What analytics does a SaaS startup need?

Website analytics that shows sources, subscription numbers from your payment tool, and some way to connect the two. Product analytics, which shows what people do inside the app, becomes helpful once you have enough users to see patterns.

### Is Google Analytics enough for a new SaaS?

For traffic, yes, and it's free. It doesn't read your subscriptions, so renewals, upgrades and cancellations won't be there unless a developer sends them. Many teams pair it with something that does.

### Can I set up analytics before I launch?

Please do. A few weeks of quiet data before launch gives you something to compare with, and you'll find any mistakes while nobody's watching.

### How much should a new SaaS spend on analytics?

It can be nothing at first. Free plans cover most small websites, and paid plans for young companies tend to sit between about $9 and $50 a month.

## One thing to do right now

If the afternoon isn't free until next week, put the script on your site today. It's the only step that gets more expensive with every day you wait.

We make PulseARR, which covers the script, the Stripe connection and the matching in one place for SaaS companies that bill with Stripe. You can [try the demo](https://app.pulsearr.com/demo) without an account to see what you'd have at 4:30.
