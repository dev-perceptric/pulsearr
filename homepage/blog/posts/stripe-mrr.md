---
title: Why Your Stripe MRR Doesn't Match Your Other Tools
description: Stripe says one MRR and your other tool says another. See the seven usual causes, a worked $50 gap that hides $1,150, and how to trace your own.
publish: 2027-01-24T15:58:00-05:00
---

Stripe says $9,700. Your other dashboard says $9,650. Which one do you put in the investor update?

Either, most likely. Both tools can read the same subscriptions correctly and still print different totals, because MRR (monthly recurring revenue, the monthly value of your subscriptions) has no official rulebook. Each company decides what to do with a coupon, a failed card or a customer who's leaving on Friday.

This guide lists the decisions that cause most gaps, shows what each is worth in dollars, and gives you a way to find your own. We make one of those other tools, PulseARR, so we'll use our rules as the comparison. Stripe's come from [its definitions page](https://docs.stripe.com/billing/subscriptions/analytics) and [its MRR support article](https://support.stripe.com/questions/understanding-monthly-recurring-revenue-%28mrr%29).

## The short version: where the rules differ

| Situation | Stripe Billing reports | PulseARR |
|---|---|---|
| Yearly plan | One twelfth a month | One twelfth a month |
| Coupon for a few months | You choose whether to subtract it | Subtracted while it lasts |
| Permanent coupon | Subtracted | Subtracted |
| Late payment | Counts while `past_due`, until canceled or `unpaid` | Counts until 30 days past due |
| Cancellation set for the period's end | Stops counting when the request is made | Counts until the plan ends |
| Usage-based prices | Left out of standard MRR | Last invoiced amount carries forward |
| Other currencies | A currency adjustment as rates move | Converted at the rate on the day the customer's MRR changed |
| Days | Your account's time zone in charts, UTC in downloads | UTC |

The first row is good news. If yearly plans are the reason for your gap, the other figure probably isn't MRR at all. It's likely to be payments, sometimes called gross volume.

## A $50 gap that hides $1,150

Let's put numbers on it. This company is made up. It has 100 customers on a plan that costs $100 a month, so at full price it's worth $10,000. Then real life happens:

- 8 customers have a coupon for 50% off for three months, worth $400 a month.
- 3 customers asked to cancel, and their paid month hasn't finished. They're worth $300.
- 2 customers have been late for 40 days, and Stripe still has them as `past_due`. They're worth $200.
- Extra usage added $250 to last month's invoices.

In this account, Stripe is set to leave temporary discounts alone. Here's how each tool gets to its number:

| | Stripe | PulseARR |
|---|---|---|
| Full price of 100 customers | $10,000 | $10,000 |
| Temporary coupons | no change | -$400 |
| Leaving at the period's end | -$300 | no change |
| 40 days late | no change | -$200 |
| Usage | not counted | +$250 |
| **MRR** | **$9,700** | **$9,650** |

The totals are $50 apart, which looks like a rounding problem. Underneath, the two tools disagree about $1,150 of MRR across four groups of customers.

Two lessons come out of that. A small gap doesn't prove the tools agree. And comparing totals won't tell you why they differ, so you'll need to go down to customers.

## The seven causes, one by one

### 1. You're comparing payments with MRR

Gross volume counts a $1,200 yearly payment as $1,200. MRR counts it as $100. If one number leaps around from month to month and the other climbs gently, this is your answer, and you can stop here.

### 2. Coupons

In Stripe, select **Configure** on the Billing overview page to see whether recurring and one-time discounts are subtracted. Changes take 24 to 48 hours to appear. If you've ever run a launch offer, check this first, because one popular code can shift MRR by several percent.

### 3. Late payments

Stripe keeps a `past_due` subscription in MRR. What happens next depends on your own retry settings: after the last attempt you can have Stripe cancel the subscription, mark it unpaid, or leave it past due. With that third setting, someone who stopped paying in the spring can still be in your MRR in the fall.

### 4. Cancellations that haven't happened yet

When a customer chooses to leave at the end of the month they've paid for, Stripe's support article says they stop counting at the time of the request. We keep them until the last day, since they're still a paying customer. Your totals meet again once the plan ends, so this gap is temporary for each person. It never fully closes, because someone is always on the way out.

### 5. Usage-based prices

Stripe keeps metered products out of standard MRR and offers a preview program for usage MRR. Other tools include it in different ways. If your pricing has a usage part, expect a gap here and decide which view helps you plan.

### 6. Exchange rates

Say you report in dollars and have a customer paying €90. At a rate of 1.10, that's $99. If the euro drops to 1.05, it's $94.50. One tool may show that as a $4.50 loss, and another may keep $99 until the customer changes something. Your customer has done nothing in either case.

### 7. Clocks and timing

An upgrade at 9 p.m. on January 31 in New York happens on February 1 in UTC. At month end, that moves it into the next report. Syncing plays a part as well, so let a new month settle for a day before you compare.

## How to find your own gap in 30 minutes

1. **Pick a past month end,** at least a few days ago, so both tools have caught up.
2. **Download Stripe's** "MRR per subscriber per month" report from the Billing overview page.
3. **Export or list customers and their MRR** from your other tool for that same day.
4. **Join the two lists in a spreadsheet.** With Stripe's customer IDs in column A and amounts in B, and the other tool's in D and E, put this in C2: `=B2-IFERROR(VLOOKUP(A2, D:E, 2, FALSE), 0)`
5. **Sort by column C.** The biggest differences rise to the top, and they usually belong to a handful of customers.
6. **Open each one in Stripe** and match it to a cause above.
7. **Look for people in only one list.** The formula above catches anyone missing from the second tool. Swap the columns to catch the reverse.

Tricky step: some people have two customer records in Stripe with the same email. Match on the customer ID where you can, because emails will merge them by accident.

After ten or so customers a pattern tends to appear. It's usually one cause repeated many times.

## Which number should you report?

Choose the one whose rules fit your question, then name it. "MRR of $9,650, after temporary discounts" is clear to everyone. A few pointers:

- **For investors,** the cautious version is easier to defend. That means subtracting discounts and dropping long-overdue customers.
- **For planning next month's cash,** look at payments and upcoming invoices. MRR isn't built for that.
- **For spotting trends,** any version works, as long as the rules stay the same.

Try not to switch tools in the middle of a comparison. December from one and January from another will show growth or losses that never took place.

## FAQs

### Why is my Stripe MRR lower than my revenue?

Yearly plans and one-time charges are the usual reasons. They add the full payment to revenue on one day, while MRR takes a monthly slice of the plan and ignores the one-off charge.

### Does Stripe MRR include past due subscriptions?

Yes. Stripe adds up subscriptions that are `active` or `past_due`, and removes them when they become canceled or unpaid.

### Can I change how Stripe calculates MRR?

Partly. You can set how discounts are treated, and whether a subscriber counts from the start of the subscription or from the first successful payment.

### Is a small difference between tools normal?

Yes, and it's worth checking the customers behind it once. If you can name the cause, you can stop worrying about it.

## One sentence that saves the next argument

Write down which tool your team reports from and its rules for coupons, late payments and cancellations. Put it at the top of your metrics document. The [reference for annual plans, coupons and trials](#annual-plans-mrr) can supply the wording, and the [manual Stripe calculation](#calculate-mrr-stripe) is handy when you want a referee.

PulseARR compares its MRR with Stripe every night. To see whether our rules suit you, look through the customers in the [demo workspace](https://app.pulsearr.com/demo) first.
