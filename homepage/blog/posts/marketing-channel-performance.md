---
title: How to See Which Marketing Channels Bring Paying Customers
description: Measure marketing channel performance in six steps, from visitors to new MRR and payback, with one small worked table you can copy for your own SaaS.
publish: 2027-01-18T12:13:00-05:00
---

Put five numbers beside every channel: visitors, sign-ups, new paying customers, the monthly revenue those customers brought, and what you spent. Once those sit in one table, you can usually tell within a minute which channel deserves more of your time.

Filling in the table is the slow part. The numbers live in three or four different places, and they rarely agree on what a "channel" is. So let's build it together, step by step, with a made-up company called Tidytask that sells a $49 a month planning tool and wants to know where last quarter's customers came from.

## Step 1: Write down your channels

A channel is a group of places that bring you people in a similar way. Organic search is one, and paid search is another, even though both happen on Google.

Try to keep the list between four and eight. With twenty, each one has so few customers that you can't learn anything from it. Tidytask has four: Google search, a newsletter it sponsors, Reddit and LinkedIn ads.

Also keep two rows you didn't choose: **Direct**, for people who typed in the address, and **Unknown**, for customers whose first visit nobody saw. It's tempting to hide them. Leaving them in shows you how much of the picture you have.

## Step 2: Tag the links you control

Visits from Google and Reddit carry some information about where they came from. Links in newsletters, apps and documents often don't, and those visits end up under Direct.

UTM tags fix that. They're short labels at the end of a link, such as `?utm_source=founders-weekly&utm_medium=email`. Our [UTM guide](#utm-parameters) has a naming table to copy, which is worth doing before you make your first link. Two spellings of the same source become two rows in your report.

## Step 3: Count people, once each

For each channel, take the number of **visitors** in the period. Page views and sessions count the same person several times, and that flatters channels where people browse a lot.

Any website analytics tool has this number. Pick a period that's long enough for people to make up their minds. If your customers usually take two weeks to buy, a full quarter gives most visitors time to get there, and a single week doesn't.

## Step 4: Connect sign-ups and payments to the first visit

Here you need to know which channel each customer came from, and it's the step where most teams get stuck. You have three choices: ask people when they sign up, save the source with their account, or use a tool that links Stripe to your visitors. We compare them in [how to connect Stripe revenue to channels](#stripe-revenue-attribution).

Whichever you pick, give the credit to the first visit to begin with. Someone who discovers you on Reddit and types in your address a week later should count for Reddit. Otherwise Direct collects customers that other channels found for you.

## Step 5: Fill in the table

Here's Tidytask's quarter. New MRR is monthly recurring revenue from customers who started paying in that period.

| Channel | Visitors | Sign-ups | New customers | New MRR | Spent |
|---|---|---|---|---|---|
| Google search | 3,200 | 64 | 12 | $588 | $400 |
| Newsletter sponsorship | 650 | 39 | 7 | $413 | $900 |
| Reddit | 1,900 | 57 | 3 | $117 | $0 |
| LinkedIn ads | 1,100 | 22 | 2 | $198 | $1,200 |
| **Total** | **6,850** | **182** | **24** | **$1,316** | **$2,500** |

The $400 for Google is a freelance writer. It helps to count that kind of cost, since "free" traffic takes money or time to make. If you wrote the posts yourself, put in your hours at a rate you'd pay someone else.

## Step 6: Add three numbers that let you compare

The raw table favors big channels. These columns make a small channel and a large one comparable:

| Channel | New MRR per visitor | Cost per customer | Months to earn it back |
|---|---|---|---|
| Google search | $0.18 | $33 | 0.7 |
| Newsletter sponsorship | $0.64 | $129 | 2.2 |
| Reddit | $0.06 | $0 | 0 |
| LinkedIn ads | $0.18 | $600 | 6.1 |

- **New MRR per visitor** is new MRR divided by visitors. It tells you how good the audience is, and we explain it fully in [new MRR per visitor](#revenue-per-visitor).
- **Cost per customer** is what you spent divided by new customers.
- **Months to earn it back** is what you spent divided by new MRR. It leaves out your other costs, such as hosting and support, so treat it as the best case.

## What would you do with this?

Read it the way Tidytask's founder might.

**Google** brought the most customers and the most MRR at a low cost. It's slow to grow, so the sensible move is to keep the writer busy and look at which posts did the work.

**The newsletter** is the discovery. It had the fewest visitors on the list and the best audience by a wide margin. A second sponsorship, or a similar newsletter, is the obvious next experiment.

**Reddit** brought 57 sign-ups and only 3 customers. If you'd stopped at sign-ups, you'd have ranked it second. People there liked the tool and mostly didn't pay. That could be the wrong crowd, or a free plan that already gives them everything they need. It's worth asking a few of them.

**LinkedIn ads** are the hard one. Two customers paying $99 each is a good sign about who clicks. At $600 per customer, though, it takes half a year to earn the money back. With only two customers, we can't be sure of either number. One more sale would have brought the cost down to $400.

That last point deserves a rule of its own: **avoid big decisions on a channel with fewer than about 10 customers.** Until then, treat the number as a hint and keep the test going, if you can afford to.

## Keep it going without extra work

Do this once a month on the same day, and use the same definitions each time. What you're watching for is a channel that moves for two or three months in a row. A single odd month is usually luck.

After three months or so, add one more column: how many of each channel's customers are still paying. A channel can look wonderful at the first payment and lose half its customers by spring. We cover that in [comparing LTV by channel](#ltv-by-channel).

You can do all of this in a spreadsheet. If you'd rather not fill it in by hand, we make PulseARR, which reads Stripe and your website and keeps visitors, new customers, new MRR and churned MRR side by side for each channel. It doesn't import ad spend, so you'd still do the cost columns yourself.

## FAQs

### What is a good marketing channel performance metric for SaaS?

New MRR by channel, with new MRR per visitor beside it. The first shows how much a channel brings in today, and the second suggests what might happen if you sent more of the same people.

### How often should I review my channels?

Monthly is enough for most small teams. Weekly numbers jump around too much when you get a handful of customers, and they can talk you into stopping something that was working.

### How do I measure a channel like a podcast, where nobody clicks?

Ask new customers how they heard about you, in an open text box. You can also give the podcast its own short address, such as yoursite.com/show, which sends people on to a tagged link.

### What if most of my customers show up as Direct?

Start with your links. Emails, PDFs, social apps and messages are common sources of untagged visits. After you tag those, whatever stays in Direct is mostly people who already know your name.

## Your first table can be small

Pick last quarter and your three biggest channels, and fill in only visitors and new customers. Those two columns alone answer more than most reports do, and you can add the money next week.

For an idea of what it looks like when it fills itself in, open Channels in our [live demo](https://app.pulsearr.com/demo).
