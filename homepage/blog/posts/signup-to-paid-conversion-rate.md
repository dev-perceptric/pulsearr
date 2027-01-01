---
title: How to Track Conversions From Signup to Paid
description: Track your signup-to-paid conversion rate with three numbers, the exact place each one lives, a SQL query to copy and the growth trap to avoid.
publish: 2027-02-22T19:17:00-05:00
---

You need three numbers: how many people signed up, how many of *those same people* paid, and how many days it took them. The first lives in your own database. The second lives in Stripe. The third only exists once you put the two together.

Divide the second by the first, and you have your signup-to-paid conversion rate. If 200 people signed up in March and 16 of them have paid, it's 8%.

The words "those same people" carry most of the weight here. Get them wrong, and your rate can fall while your business is doing better than ever. Let's look at that trap first, because nearly everyone walks into it.

## The growth trap

The quick way to calculate the rate is to divide this month's new customers by this month's sign-ups. Here's what that gives a made-up company where exactly 10% of people pay, always in the month after they sign up:

| Month | Sign-ups | New customers that month | Quick rate | True rate |
|---|---|---|---|---|
| January | 100 | 10 | 10% | 10% |
| February | 100 | 10 | 10% | 10% |
| March | 200 | 10 | 5% | 10% |
| April | 400 | 20 | 5% | 10% |
| May | 400 | 40 | 10% | 10% |

In March, sign-ups doubled and the quick rate fell by half. Someone would have called a meeting. Nothing was wrong, though. March's sign-ups just hadn't had their turn yet.

The fix is to group people by when they **signed up**, and give each group the same amount of time to pay. A group like that is called a cohort. So the question becomes: "Of the people who signed up in March, how many paid within 30 days?"

## Number 1: sign-ups, from your database

A sign-up is a new account. That sounds obvious until you look at the table and find your own tests, a dozen bots and one person with four accounts.

Agree on a rule and write it down. A reasonable one is: one per person, email confirmed, your own company's addresses left out. If you invite teammates into shared accounts, count accounts rather than people, because only one of them will pay.

What matters most is that the rule stays the same every month.

## Number 2: first payments, from Stripe

Count someone as paid when money arrives for the first time. A few things look like payments and aren't:

- **A trial that just started.** In Stripe, the subscription already exists, with the status `trialing`. No money has moved.
- **A $0 invoice.** Trials and 100% coupons can produce those.
- **A payment that was refunded the same day.** Decide whether you count it, and be consistent.

The dependable signal is the `invoice.paid` event with an amount above zero. Save its date with the account the first time you see it:

```js
if (event.type === "invoice.paid") {
  const invoice = event.data.object
  if (invoice.amount_paid > 0) {
    await db.query(
      `update accounts set first_paid_at = to_timestamp($1)
       where stripe_customer_id = $2 and first_paid_at is null`,
      [event.created, invoice.customer]
    )
  }
}
```

The `first_paid_at is null` part makes sure renewals don't overwrite the date. For this to work, store the Stripe customer ID with each account when you create it.

## Number 3: the time between them

Once both dates sit in one row, one query gives you everything. This is for Postgres:

```sql
select
  date_trunc('month', created_at)::date as signed_up_in,
  count(*) as signups,
  count(*) filter (
    where first_paid_at <= created_at + interval '30 days'
  ) as paid_in_30_days,
  round(100.0 * count(*) filter (
    where first_paid_at <= created_at + interval '30 days'
  ) / count(*), 1) as conversion_rate,
  percentile_cont(0.5) within group (
    order by first_paid_at - created_at
  ) as typical_time_to_pay
from accounts
where created_at < now() - interval '30 days'
group by 1
order by 1;
```

The `where` line leaves out anyone who signed up less than 30 days ago, since they haven't had their full time. Your newest month may look small for that reason, so skip it until it's complete.

Use a longer period than your trial. If your trial lasts 30 days, a 30-day limit would miss almost everyone. Try 45 or 60. A good test is to look at how long your last 50 customers took, and choose a number that covers about nine out of ten.

## No developer? Do it once a month by hand

1. Export last quarter's sign-ups with their email and date.
2. Export your payments from Stripe, and keep only the earliest one for each email.
3. Look up each sign-up's first payment date with XLOOKUP.
4. Subtract the dates, and count the rows with 30 days or fewer.

It takes about half an hour, and it gives you the same answer as the query. The weak spot is email: someone who signs up with a personal address and pays with a company card under another address will look unpaid. Check the ones you recognize.

## What's a good rate?

It depends more on how people sign up than on how good your product is. Asking for a card before the trial means far fewer people begin, and far more of them pay. An open free plan does the opposite. So comparing your rate with a company that has a different setup will only confuse you.

Compare with yourself. Each of these tells you something:

- **This cohort against the last three.** Is it drifting up or down?
- **Each channel against the average.** People from a comparison page often pay at several times the rate of people from a launch site.
- **Each plan or trial type,** if you offer more than one.

If you want outside figures for context, we go through what's known, with sources, in [SaaS conversion rate benchmarks](#saas-conversion-rate-benchmarks).

## Split it by channel

This is where the rate becomes useful for marketing. Here's a made-up month of 200 sign-ups, each given 30 days:

| First source | Sign-ups | Paid in 30 days | Rate |
|---|---|---|---|
| Google search | 90 | 9 | 10.0% |
| Product Hunt | 70 | 1 | 1.4% |
| Partner newsletter | 15 | 4 | 26.7% |
| Direct and unknown | 25 | 2 | 8.0% |
| **All** | **200** | **16** | **8.0%** |

The overall 8% hides two very different stories. Without the Product Hunt crowd, the rate would be 11.5%. So if you had a launch this month, a falling rate may mean only that more curious people came by.

To add the source column, you need to record where each person came from before they signed up. Our guide to [tracking sign-up sources](#track-signup-source) has the code.

## When the rate is low, look at the gap

The number tells you that people stop. To learn where, check two things in between:

**Did they reach the useful part?** Pick one action that shows someone got value, such as sending a first invoice. Of those who do it, how many pay? If that share is high, your job is to get more people to the action. Discounts won't help much.

**Did they come back?** People who never return after the first day weren't convinced, or they got interrupted. A friendly, short email the next morning brings a few of them back, and the replies tell you what went wrong for the rest.

Then ask ten people who didn't pay: "What were you hoping it would do?" It's a gentle question, and the answers are specific.

## Where PulseARR fits

We make PulseARR, so here's what it covers and what it doesn't. You can record a sign-up as a goal, it shows new paying customers and new MRR by channel, and each customer's page lists their visits from first page to first payment. It doesn't draw funnels, and it won't calculate the 30-day cohort rate above for you. The query does that better. If you want funnels with every step, look at the product tools in our list of [funnel analysis tools](#best-funnel-analysis-tools).

## FAQs

### How do you calculate signup-to-paid conversion rate?

Take everyone who signed up in a period, count how many of them paid within a fixed number of days, and divide the second by the first. Multiply by 100 for a percentage.

### Is trial-to-paid the same as signup-to-paid?

Only if every sign-up starts a trial. If you have a free plan, or people create an account before choosing a trial, track both. Signup-to-paid covers the whole way, and trial-to-paid covers the last part.

### How many sign-ups do I need before the rate means something?

About 100 per group is a comfortable minimum. With 20 sign-ups, one extra customer moves your rate by five points, and that's too jumpy to act on.

### Should I count people who upgrade after six months?

Keep them out of the 30-day rate, and note them separately. On a free plan they can be a big group, so it's worth adding a second column for "paid within 180 days".

## Write down your rule first

Before you calculate anything, write one sentence: "A sign-up is ___, paid means ___, and we give people ___ days." With that settled, next month's number will mean the same as this month's, which is what makes it useful.

After that, if you'd like to see paths from sign-up to payment for a sample company, they're in the [PulseARR demo](https://app.pulsearr.com/demo).
