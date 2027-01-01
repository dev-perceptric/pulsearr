---
title: How to Find Which Channels Bring Customers Who Churn
description: Two channels can bring the same new MRR and very different customers. Learn to measure churn by acquisition channel, by spreadsheet or with PulseARR.
publish: 2027-02-06T20:23:00-05:00
---

Some channels send people who stay for years. Others send people who try your product, like the launch discount, and are gone by the second invoice. Your overall churn rate blends them together, so you can't tell which is which.

To find out, you need three things: where each customer first came from, when they started paying, and whether they're still paying after the same amount of time. Group customers by channel, compare them at the same age, and the weak channels stand out.

Here's how to do that in a spreadsheet, how to read the result without fooling yourself, and how PulseARR does it. PulseARR is ours, and this is the report we'd most like you to see, so keep that in mind. The spreadsheet version is free and works fine.

## Why new revenue isn't enough

Here's a made-up project tool, looking at customers who started at least three months ago. MRR is monthly recurring revenue.

| Channel | Customers | First MRR each | New MRR |
|---|---|---|---|
| Google search | 24 | $49 | $1,176 |
| Product launch | 30 | $39 | $1,170 |
| Newsletter sponsor | 12 | $69 | $828 |

If you stop here, search and the launch look equally good, and the newsletter comes last. You'd plan another launch.

Now add what happened over the next three months:

| Channel | Still paying after 3 months | MRR kept | Worth each so far |
|---|---|---|---|
| Google search | 20 of 24 (83.3%) | 83.3% | $138.83 |
| Product launch | 13 of 30 (43.3%) | 43.3% | $85.80 |
| Newsletter sponsor | 11 of 12 (91.7%) | 91.7% | $201.25 |

"Worth each" is everything a channel's customers paid in MRR terms over those three months, divided by how many customers it brought. The launch brought the most people and kept fewer than half. The newsletter brought the fewest, and each one has been worth more than twice as much as a launch customer.

You'd plan something different now.

## The rule that keeps this fair

**Only compare customers at the same age.**

It's easy to miss. Suppose you started a podcast campaign five weeks ago and its customers show 100% retention. They haven't had time to leave yet. Meanwhile your blog, with two years of customers behind it, looks terrible because people have had two years to cancel.

So choose an age, such as three months, and leave out anyone who started more recently than that. Then ask the same question of everybody: three months after your first payment, were you still paying?

## How to do it in a spreadsheet

### 1. Get the source of each customer

This is the hard part, and it's fine if your first attempt has gaps. You have a few options:

- Look at where each customer's first visit came from in your analytics tool, if it records people.
- Save the source at sign-up and pass it to Stripe with the checkout. Our guide to [tracking where signups come from](#track-signup-source) explains how.
- Use answers to "How did you hear about us?" for customers you already have.

When you don't know, write "Unknown". Guessing would pollute the groups you can trust.

### 2. Build one row per customer

| A | B | C | D | E |
|---|---|---|---|---|
| Customer | Channel | Started paying | Stopped paying | First MRR |
| cus_01 | Google search | 2026-06-04 | | 49 |
| cus_02 | Product launch | 2026-06-12 | 2026-07-12 | 39 |

Leave "Stopped paying" empty for people who are still with you.

### 3. Mark who's old enough, and who stayed

In F2, check whether they started at least three months ago:

```
=IF(EDATE(C2,3)<=TODAY(),1,0)
```

In G2, check whether they were still paying at the three-month mark:

```
=IF(AND(F2=1,OR(D2="",D2>EDATE(C2,3))),1,0)
```

### 4. Add it up by channel

With a channel name in J2:

- Old enough: `=SUMIFS(F:F,B:B,J2)`
- Stayed: `=SUMIFS(G:G,B:B,J2)`
- Retention: stayed divided by old enough

That's the whole report. Changing the 3 to a 6 gives you the six-month view.

This sheet assumes nobody changes plan. If upgrades matter for your product, you'd need each customer's MRR at the three-month mark as well, and that's the point where a tool starts to save you real time.

## How PulseARR does it

In the app, open **Channels** and switch from Revenue to **Who stays**. You can group by channel, source, campaign or first page, and pick the first month or the first 3, 6 or 12 months.

Each row shows customers, first MRR each, how many are still paying, MRR kept, and what each customer has been worth. Some of our choices may be useful for your own sheet:

- **Nobody's counted early.** A customer only enters the three-month view three months after their own first day.
- **Small groups are labeled.** With fewer than five customers old enough, a row says "Few customers" and sits below the rest, so two lucky sign-ups can't top the list.
- **Unknown stays visible.** Customers whose first visit wasn't seen get their own row.

It has limits. The full credit goes to the first visit, even if someone saw three of your ads after that. Only Stripe subscriptions are included. And it starts recording visits on the day you add the script, so customers from before then appear as Unknown.

## What to do with the answer

A leaky channel doesn't always deserve to be cut. Ask why first.

| What you find | Likely reason | Something to try |
|---|---|---|
| People leave after one payment | The offer attracted bargain hunters | Use a longer trial in place of a deep discount |
| They leave in the first two weeks | The ad or post promised something else | Match the landing page to what the product does |
| They stay, and downgrade | They're smaller than your usual customer | Point them to a smaller plan from the start |
| Low retention, and the channel is free | They cost you little | Keep it, and spend no extra time on it |

Then bring in cost. If the launch in our example took a weekend and no money, $85.80 per customer is a fine return. If it cost $100 per customer, you've lost money on every one. Our guide to [CAC payback](#cac-payback-period) helps with that sum.

## How many customers do you need?

More than most people expect. With 5 customers in a group, one person leaving moves retention by 20 points. With 25, it's 4 points.

A workable habit is to treat anything under 10 as a hint and to wait for 25 or more before you move real money. If a channel brings two customers a month, look at six or twelve months of sign-ups together.

## FAQs

### What is churn by acquisition channel?

It's the share of customers who cancel, worked out separately for each place customers came from, such as search, ads or a partner. It tells you whose customers last.

### Which channels usually have the lowest churn?

It varies so much by product that we'd rather not guess. The same newsletter that's perfect for a design tool can be useless for payroll software. Your own table will tell you more than an industry average.

### Can Google Analytics show churn by channel?

Not by itself, because cancellations happen in your billing system. A developer can send them in as events, and then you'd have to keep those events accurate over time.

### How long should I wait before judging a channel?

At least one full billing cycle plus your usual trial length. Three months is a good first checkpoint for monthly plans. For yearly plans, the real test comes at the first renewal.

## Try it on one channel

Pick the channel you're proudest of and look up its last 20 customers by hand. Count how many are still here. You'll either feel great about it or save yourself a quarter of effort.

To see a filled-in version, open Channels in the [live demo](https://app.pulsearr.com/demo), press Who stays and switch between 1 and 3 months.
