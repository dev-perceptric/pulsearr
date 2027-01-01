---
title: How to Do a Cohort Analysis With Stripe Data
description: Turn a Stripe export into a retention table in a spreadsheet, with every formula you need, then learn to read it and avoid the trap in the averages.
publish: 2027-02-21T14:58:00-05:00
---

A cohort is a group of customers who started in the same month. A cohort analysis follows each group and asks: one month later, how many were still paying? Two months later? Three?

You can build one from a Stripe export in about half an hour. It answers a question that your churn rate can't, because churn mixes people who joined last week with people who've been with you for two years. Cohorts show whether newer customers are staying longer than older ones, which is a good sign that your product is getting better.

We'll make it in a spreadsheet first. At the end, there are two ways to have it done for you.

## What you'll end up with

This is a made-up example, and it's the table we're aiming for. Each row is a group, and each column is the number of months since they started:

| Started | Customers | Month 0 | Month 1 | Month 2 | Month 3 | Month 4 |
|---|---|---|---|---|---|---|
| August | 20 | 100% | 85% | 75% | 70% | 70% |
| September | 25 | 100% | 88% | 72% | 68% | |
| October | 16 | 100% | 94% | 88% | | |
| November | 24 | 100% | 79% | | | |

The blank corner is normal. November's customers haven't had a second month yet.

## Step 1: Download the right report

In Stripe, open the Billing overview page and find the report downloads. Choose **MRR per subscriber per month**. [Stripe describes it](https://docs.stripe.com/billing/subscriptions/analytics#downloadable-reports) as the monthly recurring revenue for each subscriber at the end of each month, which is precisely the raw material we need.

You'll need to be using Stripe Billing for subscriptions, and to be in live mode.

## Step 2: Tidy it into three columns

Put the data in a tab called `Data`, with one row per customer per month:

| A: Customer | B: Month | C: MRR |
|---|---|---|
| cus_01 | 2026-08-31 | 49 |
| cus_01 | 2026-09-30 | 49 |
| cus_02 | 2026-08-31 | 49 |

Column names in your download may be different, so rearrange it to match. Check that column B holds real dates and not text, because the formulas depend on that. If the dates line up on the left side of the cell, they're probably text.

## Step 3: Add three helper columns

These go in row 2 of the same tab. Copy each one down.

**D: the first day of this row's month**

```
=EOMONTH(B2,-1)+1
```

This step looks odd, and it saves you from a nasty surprise. Months end on the 28th, 30th or 31st, and counting from January 31 to February 28 gives zero full months. Starting every month on the 1st avoids that.

**E: the month this customer started**

```
=MINIFS(D:D,A:A,A2,C:C,">0")
```

It finds the earliest month in which they had any MRR.

**F: months since they started**

```
=DATEDIF(E2,D2,"M")
```

If a row comes before the customer's first paid month, you'll get an error there. That's fine, since those rows have no MRR, and the next step ignores them.

## Step 4: Build the grid

In a new tab, list each starting month down column A, as the first of the month (2026-08-01 and so on). Put 0, 1, 2, 3 across row 1 from column C.

In B2, count the group:

```
=COUNTIFS(Data!E:E,$A2,Data!F:F,0,Data!C:C,">0")
```

In C2, work out the share still paying, then copy it across and down:

```
=COUNTIFS(Data!E:E,$A2,Data!F:F,C$1,Data!C:C,">0")/$B2
```

Format it as a percentage and add a color scale. For months that haven't happened yet you'll see 0%, so delete those cells by hand. Otherwise they look like a disaster.

## Step 5: Make the revenue version

Counting people treats a $19 customer and a $400 customer alike. For the money view, swap the count for a sum:

```
=SUMIFS(Data!C:C,Data!E:E,$A2,Data!F:F,C$1)/SUMIFS(Data!C:C,Data!E:E,$A2,Data!F:F,0)
```

This one can go above 100%, because people who upgrade can more than replace those who left. If it does, take a moment to enjoy it.

## How to read the table

**Read across** to see one group's life. August lost three people in its first month, two in its second, one in its third, and then it stopped. When a row levels off like that, the people left have made your product part of their routine.

**Read down** to see whether you're improving. Look at Month 1: 85%, 88%, 94%, then 79%. Three months of progress, then a step back in November. What was different? A new channel, a discount, a change to sign-up? That's the question to chase.

**Look for the cliff.** The column with the biggest drop shows when you lose people. In this table it's the first month for most groups, which points to onboarding.

## The trap in the average row

It's natural to add a row that averages each column. Weight it by customers, so larger groups count more:

| | Month 1 | Month 2 | Month 3 | Month 4 |
|---|---|---|---|---|
| Still paying | 73 of 85 | 47 of 61 | 31 of 45 | 14 of 20 |
| Average | 86% | 77% | 69% | 70% |

See how Month 4 is higher than Month 3? Nobody came back to life. Month 4 only includes the August group, while Month 3 includes August and September. The groups behind each figure change as you move right.

So be wary of the last columns, where one or two groups decide everything.

## How many customers do you need?

With 20 people in a group, each one is worth 5 points. November's 79% is 19 of 24, and two more stayers would have made it 88%. Try not to rewrite your onboarding over two people.

If your groups are under 15 or so, combine months into quarters. You'll wait longer for answers, and they'll be steadier.

## Getting it without the spreadsheet

**Stripe's own table.** Stripe Billing includes [retention by cohort](https://docs.stripe.com/billing/subscriptions/analytics), for subscribers and for revenue. If you only need the standard view, look there before building anything.

**PulseARR.** Our tool has a Cohorts page that shows the same table for customers or MRR, over 6, 12 or 24 months, from your Stripe data. It differs from the spreadsheet in one way: Month 0 is the end of the month people joined, measured against everyone who started. Someone who joins on the 3rd and leaves on the 20th counts as a loss there, while a month-end report never sees them. It can also follow customers by [the channel they came from](#churn-by-acquisition-channel), on a separate page.

More tools with cohorts are in our list of [subscription analytics software](#best-subscription-analytics-software).

**The spreadsheet** still wins when you want unusual groups, such as people who used a certain coupon or came from one sales rep.

## FAQs

### What is a cohort in SaaS?

A group of customers who share a starting point, usually the month they began paying. Following the group over time shows how well you keep customers.

### What is a good retention rate in month one?

It depends on price, audience and whether people pay monthly. Judge a new group against your own earlier groups, since they met the same product and the same plans.

### How far back should a cohort analysis go?

Twelve months is a good default. With less history than that, use what you have and add a row each month.

### Should yearly customers be in the same table?

Preferably not. They can't leave until their renewal, so they hold at 100% for a year and hide what monthly customers are doing. Give them a table of their own.

## Before you close the tab

Save the file with the formulas in place. Next month you'll only need to paste in the fresh export and extend the grid, which is a five-minute job.

Then pick the steepest drop in your table and write to three people who left at that point. A cohort tells you when, and they can tell you why.
