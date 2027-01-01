---
title: What Is MRR? Formula, Types and Examples
description: MRR is what your subscriptions are worth each month. Learn the formula and the five types of MRR by following one customer from sign-up to comeback.
publish: 2027-01-20T09:08:00-05:00
---

If every customer stayed exactly as they are today, how much would they pay you next month? That's MRR.

The letters stand for monthly recurring revenue. "Recurring" is the word that matters most. A $2,000 website job you finished in May is revenue, and it isn't recurring. Forty people paying you $50 a month is $2,000 that should still be there in June.

Below you'll find the formula, the five ways MRR can change, and what it's useful for. We make PulseARR, a tool that tracks MRR from Stripe, though you won't need it or any other tool to follow along.

## The MRR formula

For a business with one price, it's a single multiplication:

**MRR = paying customers × what each one pays per month**

Say 80 people pay $25 a month. Your MRR is $2,000.

Once you have more than one plan, add up each customer's own monthly amount. Here's a made-up podcast hosting service with three plans:

| Plan | Customers | Monthly amount each | MRR |
|---|---|---|---|
| Solo, $15 a month | 64 | $15 | $960 |
| Team, $60 a month | 11 | $60 | $660 |
| Solo yearly, $144 a year | 20 | $12 | $240 |
| **Total** | **95** | | **$1,860** |

The yearly plan is spread over twelve months, so $144 becomes $12. Those 20 people may all have paid in January, and the service still has to look after them in November.

## The five types of MRR

MRR only changes when a customer does something, and there are five things they can do. It's easiest to see them in the story of one person.

Meet Lena, a made-up customer of that same hosting service, in a year when its prices were a little different:

| Month | What Lena did | Her MRR goes | Change | Type |
|---|---|---|---|---|
| March | Started paying for her first show | $0 to $40 | +$40 | New |
| May | Added a second show | $40 to $90 | +$50 | Expansion |
| August | Moved to a smaller plan | $90 to $60 | -$30 | Contraction |
| October | Canceled | $60 to $0 | -$60 | Churned |
| January | Came back | $0 to $40 | +$40 | Reactivation |

Add up the changes and you get $40, which is what Lena pays now. That always works. If you add every change from every customer since your first day, you'll land on today's MRR.

### New MRR

This is the monthly amount from people paying you for the first time. It's the number marketing has the most influence on, so it's often the one a small team watches daily.

### Expansion MRR

Existing customers paying more: a bigger plan, extra seats, an add-on, or a discount that ran out. It tends to cost less than finding someone new, because they already know you.

### Contraction MRR

Existing customers paying less, while still paying something. It's easy to overlook because nobody left. A rise in contraction can be an early sign that people are getting less from your product than they expected.

### Churned MRR

What canceled customers used to pay. In PulseARR, a customer whose invoice is more than 30 days past due counts here as well, and moves back when they pay.

### Reactivation MRR

Customers who left and returned. Some tools fold this into new MRR. Keeping it apart is useful, because a good win-back email and a good advert are different jobs, and you'd like to know which one worked.

## What MRR leaves out

Some money is welcome and still doesn't belong in this number:

- **One-time payments,** such as setup fees and lifetime deals, because they won't come again.
- **Free trials,** because nobody has agreed to pay yet.
- **Sales tax,** because it was never yours.
- **Refunds of a single payment,** when the subscription carries on at the same price.

Usage charges sit in the middle. If people pay per message or per gigabyte, next month's amount is a guess. Stripe keeps metered products out of its standard MRR, as [its definitions explain](https://docs.stripe.com/billing/subscriptions/analytics). PulseARR carries the last invoiced amount forward. So two careful tools can look at one account and disagree, and you'll want to know which approach yours takes.

## MRR isn't revenue, profit or cash

These four get mixed up in conversation all the time. Take one customer who signs a $600 yearly plan in April and pays straight away:

- **Cash in April:** $600, minus payment fees.
- **MRR:** $50 from April onward.
- **Accounting revenue:** about $50 for each month of service you deliver, following rules your accountant knows.
- **Profit:** whatever remains after you've paid for hosting, tools and people.

MRR is a management number. There's no official standard for it, so you won't find it on a tax form, and you should be careful about comparing yours with a stranger's on the internet.

## What can MRR tell you?

On its own, one MRR figure says little. It gets interesting with a second one next to it:

- **This month and last month** show whether you're growing.
- **New and churned** show whether growth comes from finding people or from keeping them.
- **MRR and customer count** show whether your average customer is getting bigger.
- **MRR by channel** shows which marketing brings people who pay.

Say MRR rose from $1,860 to $2,010. If $150 came from ten new customers with no one leaving, keep going. If $550 came in and $400 went out, your next project is probably finding out why people leave. We take a month like that apart in [what is net new MRR](#net-new-mrr).

## Three slips that are easy to make

**Counting the whole yearly payment.** This is the most common one. It makes the sales month look huge and the next eleven look dull.

**Letting trials in early.** If 30 people start a $20 trial, it feels like $600. When 5 of them pay, it's $100.

**Changing the rules halfway.** Suppose you start subtracting coupons in June. MRR drops, and it looks as if you lost customers. If you do need to change a rule, recalculate the earlier months as well.

## How to find your own number

With fewer than about 50 customers, a spreadsheet does the job, and our [step-by-step guide to calculating MRR from Stripe](#calculate-mrr-stripe) gives you a formula to copy. If you bill through Stripe, its Billing reports show MRR as well.

After that, think about what you want to know next. If it's the yearly figure investors ask for, read [MRR vs ARR](#mrr-vs-arr). If it's where your paying customers come from, that's the part we built PulseARR for.

## FAQs

### What does MRR stand for?

Monthly recurring revenue. In a SaaS business, it's the total monthly value of every active subscription.

### Can MRR be negative?

Your total can't go below zero. Net new MRR, which is the change over a month, can be negative, and it will be in any month when you lose more than you add.

### Is MRR the same as monthly revenue?

Not usually. Monthly revenue includes one-time sales, and it may count money when it arrives. MRR only covers subscriptions, and it spreads long plans across their months.

### What is a good MRR for a startup?

It depends on your costs. A useful first milestone is the MRR that covers your hosting, tools and one modest salary. Work that out for yourself, since it tells you more than any average.

## Your turn

Pick three customers: one monthly, one yearly and one with a discount. Work out the MRR for each on paper. Once those three make sense, the rest of your list will too, and the charts you read from now on will feel a lot less mysterious.
