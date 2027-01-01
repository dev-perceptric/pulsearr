---
title: What Is Revenue Attribution? A Plain Guide for SaaS
description: Learn what revenue attribution is, how the main models share credit, and how to set it up for a SaaS in five steps, with worked examples you can follow.
publish: 2027-01-11T17:26:00-05:00
---

Revenue attribution helps you answer a question every small SaaS team runs into sooner or later: we're writing posts, sending emails and paying for a few ads, so which of those is bringing in the customers?

In this guide you'll learn what the term means, how the main methods share out credit, and how to set it up without a data team. There are small worked examples along the way, and you won't need any math beyond division.

We make PulseARR, which is an attribution tool, so we have a stake in this topic. You can do everything here with other tools, and one of the methods only needs a spreadsheet.

## What is revenue attribution?

Revenue attribution is the practice of linking the money you earn to the marketing that led to it. Instead of saying "our blog had 4,000 visitors", you can say "our blog brought in 9 customers who pay us $610 a month".

It works by joining two records:

- **How someone found you:** the channel, campaign and first page of their visit.
- **What they paid:** the amount, when they paid it, and whether they're still paying.

Your analytics tool has the first record, and your payment tool has the second. They don't know about each other until something connects them.

Here's a made-up customer, to show what it looks like when they're joined:

| Date | What Priya did | What you learn |
|---|---|---|
| March 3 | Asked ChatGPT for a tool and opened your comparison page | Where the customer came from |
| March 9 | Typed in your address and read the pricing page | They were thinking about it |
| March 12 | Started a free trial | They have a name now |
| March 26 | Paid $49 for the first month | What that first visit was worth |

If you only looked at March 26, you'd see a customer who typed in your address, and you'd file them under "direct". The comparison page did the hard part, and it would get no credit.

## Why SaaS teams need it

The channel that sends the most visitors often isn't the one that brings in the most money. Here's how that looks in the PulseARR demo account, where MRR is monthly recurring revenue, or what your subscriptions bring in each month:

{{chart:channels}}

Going by visitors, you'd spend your next month on Google and X. Going by revenue, you'd want to know why ChatGPT is sending you such good customers, and how to get more of them.

Subscriptions add a second reason. A customer who pays $49 and leaves after a month is worth far less than one who stays for two years. If you stop counting at the first payment, both look the same.

## Revenue attribution vs marketing attribution

People mix these up all the time, and it's an easy mistake because the two overlap.

**Marketing attribution** gives credit for any result you choose, such as a sign-up, a demo or a download. **Revenue attribution** only gives credit for money.

Say a campaign brings 50 sign-ups and another brings 20. Marketing attribution would call the first one the winner. If 2 people from the first campaign paid you and 8 from the second one did, revenue attribution would tell you the opposite.

Sign-ups are still worth watching, because they arrive sooner. A good rule is to use sign-ups for this week's small decisions, and revenue for where next quarter's budget goes.

## The main attribution models

An attribution model is a rule for who gets credit when a customer visited more than once. Here are four common ones, using a single $100 sale:

{{chart:models}}

Here's when each one helps:

- **First touch:** all the credit goes to the visit that introduced you. It's the one to use when you want to know how new people find you.
- **Last touch:** all the credit goes to the final visit. It tells you what people do right before they pay, and it tends to overpraise direct visits and searches for your own name.
- **Last click, ignoring direct:** the same idea, except that it skips visits where someone typed in your address. That makes it a bit fairer to your marketing.
- **Linear:** everyone gets an equal share. It's fair to every channel, and it can leave you without a clear answer.

There are others, including models that weigh recent visits more heavily. We go deeper in our guide to [marketing attribution software](#best-marketing-attribution-software).

### Which model should you start with?

For a young SaaS, we'd suggest first touch. Your biggest job right now is usually getting discovered, and first touch answers that directly. It's also simple enough to explain to a co-founder in one sentence, so people tend to trust it.

Consider a more detailed model once you run several paid campaigns at once and the same customers see most of them. Before that point, you'd be dividing a small number of sales into even smaller pieces, and the result would mostly be noise.

## How to set up revenue attribution in five steps

### 1. Tag your links

Start here, because nothing else works well without it. A UTM tag is a bit of text at the end of a link that says where a click came from:

`https://yoursite.com/?utm_source=newsletter&utm_medium=email&utm_campaign=march-launch`

Use tags on every link you control, such as emails, ads and social profiles. It helps to agree on lowercase names and write them down, because most tools treat "Newsletter" and "newsletter" as two separate sources. Our list of [UTM tracking tools](#best-utm-tracking-tools) can help you keep them tidy.

### 2. Record the first visit

You need something on your website that remembers how a person arrived and recognizes them when they return. An analytics tool does this for you. Most use a first-party cookie, which is a small note your own site leaves in the browser. In some countries you'll need to ask visitors first.

If you'd rather build it, a developer can save the source and first page when someone lands, then store them with the account when that person signs up.

### 3. Connect the visitor to the payment

This is the trickiest step, and it's the one people skip. There are two dependable ways to do it:

- **Pass an ID through checkout.** Your website sends the visitor's ID to Stripe along with the order. It's the most reliable, because it doesn't depend on what people type.
- **Match by email.** If someone signs in with the same email they pay with, you can join the two. It's simpler, and it misses people who use a work address for one and a personal address for the other.

### 4. Choose which revenue to count

For subscriptions, new MRR is a good place to begin. It lets you compare yearly and monthly plans fairly, since a $1,200 yearly plan counts as $100 a month.

Then add one number that looks further ahead, such as how many customers from each channel are still paying after three months. That's how you'll notice a channel that sells well and doesn't last.

### 5. Give it time before you act

If people usually take three weeks to buy, a campaign you launched last Monday will look like a failure today. Wait for at least one full buying cycle, and try to have 10 or more customers from a channel before you draw conclusions. With two or three, one person changing their mind can flip your whole report.

## How to read the results

Once the numbers arrive, these three are usually enough:

- **New MRR by channel:** who brings in the most.
- **New MRR per visitor:** who brings in the best visitors. Divide new MRR by visitors. In the demo above, ChatGPT earns about $2.12 per visitor and Google about $0.26.
- **Cost to win a customer:** divide what you spent on a channel by the customers it brought. If a $600 sponsorship brought 4 customers, each one cost you $150.

Put the last one next to what those customers pay. At $50 a month, a $150 customer pays you back in three months, before your other costs. That's a much easier conversation than "the sponsorship got 900 clicks".

## What revenue attribution can't tell you

It's a useful guide, and it's never the whole truth. Here are the gaps you'll run into:

- **Some visits are invisible.** People block scripts, clear cookies or switch from phone to laptop. Expect a group of customers marked "direct" or "unknown", and don't worry if it's a big one.
- **Word of mouth leaves no trace.** If a friend recommends you over lunch, it'll look like a direct visit.
- **Credit isn't the same as cause.** An ad can get credit for a customer who was going to buy anyway.

One small habit fills in a lot of this. Add a "How did you hear about us?" question when people sign up, and leave it as an open text box. You'll be surprised how often someone writes the name of a podcast that your reports have never mentioned.

## Which tools can do it?

The right tool depends on how you sell:

| How you sell | Tools to look at |
|---|---|
| Subscriptions through Stripe | PulseARR |
| One-time sales, or several payment tools | DataFast |
| Courses and email funnels | SegMetrics |
| Sales calls and larger deals | Ruler Analytics or HubSpot |
| Only a few customers a month | A spreadsheet and your sign-up question |

That last row is a real option. With five new customers a month, you can look up each one by hand in half an hour, and you'll learn more from reading their answers than from any chart.

When you're ready to compare, our guide to [revenue attribution software](#best-revenue-attribution-software) covers prices and limits for 8 tools. If you're choosing between the first two in the table, we've also put [PulseARR and DataFast side by side](#pulsearr-vs-datafast).

## FAQs

### What is an example of revenue attribution?

A customer finds you through a blog post, comes back a week later and pays $49 a month. With first-touch attribution, the blog post gets credit for $49 in new MRR. Do that for every customer, and you can rank your channels by what they earned.

### Can Google Analytics do revenue attribution?

It can for purchases that happen on your website, if you send it an event with the amount. Renewals and cancellations happen in your payment tool, so it won't know about those unless a developer sends them too.

### What is the best attribution model for SaaS?

First touch is a good start for most small teams, because it shows how new customers discover you. Larger teams with many paid campaigns often add a multi-touch model later.

### How long does it take to see results?

Setup can take an afternoon. Useful answers take longer, usually one full buying cycle plus a few weeks, because you need enough customers from each channel to compare them.

## A good first step

If you do one thing today, tag the links in your next email. It takes five minutes, and it's the piece you can't go back and add later.

Then, when you'd like to see what joined-up numbers look like, open the [PulseARR live demo](https://app.pulsearr.com/demo) and press any channel. You'll see the customers it brought, and the page each of them read first.
