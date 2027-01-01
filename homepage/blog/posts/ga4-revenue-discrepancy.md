---
title: Why GA4 and Stripe Revenue Don't Match
description: GA4 revenue lower or higher than Stripe? Work through nine causes in order of likelihood, with a quick test for each and a fix where there is one.
publish: 2027-01-26T15:07:00-05:00
---

Say Stripe shows $10,000 for last month and GA4 shows $6,400. Your first thought is probably that something's broken. It might be, but a gap is normal even when everything works, because the two tools are counting different things.

Stripe counts money that moved. GA4 counts purchase events that a browser managed to report. **When they disagree about revenue, believe Stripe**, and use GA4 to compare channels with one another.

What you want to know is whether your gap is the ordinary kind or a setup problem. Start with the direction, because that cuts the list in half.

| GA4 is... | Look at these causes first |
|---|---|
| Much lower than Stripe | Renewals, blocked scripts, people who never reach the thank-you page |
| A little lower | Ad blockers, declined cookies, time zones |
| Higher than Stripe | Refunds, duplicate events, tax, test purchases |
| Right in total, wrong by channel | Stripe named as the source, attribution settings |

## Do this first: compare one week, payment by payment

Totals can't tell you what's wrong. Individual payments can.

1. In Stripe, export last week's successful payments to a spreadsheet, with the invoice ID, the amount and the date.
2. In GA4, open **Reports**, then **Monetization**, then **Transaction ID**, set the same week and download it.
3. Match the two lists by ID. In Google Sheets, `=COUNTIF(GA4!A:A, A2)` returns 0 for a payment GA4 missed, and 1 when it's there.

Now sort the missing ones into groups. Are they all renewals? All one plan? All from one country? The pattern usually names the cause faster than any setting will. Pick a week that ended at least three days ago, as GA4 [can take a day or two](https://support.google.com/analytics/answer/11198161) to finish its numbers.

If your transaction IDs in GA4 aren't Stripe IDs, switching to them is the best fix on this page. It makes this check possible every month.

## The causes, most likely first

### 1. Renewals never reach GA4

For a subscription business this is nearly always the biggest piece. A renewal is charged by Stripe in the background. No page opens, so no event fires.

**Test:** filter your Stripe export to first invoices only. In the Stripe API, that's a `billing_reason` of `subscription_create`. If the gap mostly vanishes, you've found it.

**Fix:** you can send renewals from your server, and our guide to [GA4 revenue tracking](#ga4-revenue-tracking) has the code. Or decide that GA4 is for new sales only, write that at the top of your report, and compare it with first invoices from now on.

### 2. Ad blockers stop the script

Many blockers stop Google Analytics and Google Tag Manager by name. How many of your buyers use one depends on who they are. Orbit Media compared GA4 with other records for 33 accounts and found [about 11% missing](https://www.orbitmedia.com/blog/inaccurate-google-analytics-traffic-sources/) on sites with no cookie banner (July 2025). Developer audiences tend to be much higher.

**Test:** look at the emails on the missing payments. If they're spread evenly over plans and countries, blocking is the likely reason.

**Fix:** there isn't a full one. Sending the purchase from your server avoids the problem, as long as you respect what the visitor agreed to.

### 3. Visitors said no to cookies

If you use a consent banner, people who decline may send nothing, or a limited signal without an identifier. In the same study, sites with a banner were missing about 20%.

**Test:** compare the share of missing payments from Europe with the share from countries where you don't show the banner.

**Fix:** none that you'd want. These people made a choice. You can treat their purchases as a known gap and estimate its size.

### 4. People close the tab early

Your event probably lives on the thank-you page. Some buyers pay, see Stripe's confirmation and leave before your page loads.

**Test:** in your Stripe export, look for customers who paid but never opened your app that same day.

**Fix:** send people straight back to your site after payment, and keep that page light so the event goes out quickly.

### 5. Refunds are missing

GA4 only subtracts a refund if you send a `refund` event. It's an easy step to miss, and skipping it pushes GA4 above Stripe's net number.

**Test:** add up last month's refunds. If that's the gap, you're done.

**Fix:** send refund events from your server, or compare GA4 with Stripe's gross volume instead of net.

### 6. Tax is counted on one side

Stripe's totals usually include VAT or sales tax. Google asks you to [leave tax out of the value](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#purchase). If your European customers all differ by roughly 20%, this is why.

**Fix:** choose one rule for both. Comparing amounts before tax is the simplest.

### 7. The same purchase is counted twice

This happens when the event is in your code and in Tag Manager too, or when someone reloads the thank-you page. GA4 removes duplicates [if the transaction ID matches](https://support.google.com/analytics/answer/12313109), so it's a problem when that ID is missing or freshly made on each load.

**Test:** open your thank-you page with DebugView running and reload it. Two purchases with two different IDs means you've found the bug.

### 8. Time zones and currencies

GA4 uses your property's time zone. Stripe uses the one in your account settings. A payment at 11:30 pm can land on different days, or even in different months. Currency adds a small gap as well, since GA4 converts using [the day before's exchange rate](https://support.google.com/analytics/answer/9796179).

**Fix:** set the same time zone in both. Small currency differences are fine to live with.

### 9. Test payments and your own purchases

Trying out your live checkout sends a real event. If you refund yourself afterwards, Stripe forgets it and GA4 remembers.

**Fix:** use a 100% off code for tests, so the value is zero.

## When the total is right but the channels are wrong

If Stripe appears as a traffic source, visitors are coming back from checkout as if it had sent them to you. Add your payment page to GA4's [list of unwanted referrals](https://support.google.com/analytics/answer/10327750), and it stops for new visits.

Also check which report you're in. Traffic acquisition looks at the session in which someone bought. User acquisition looks at how they first arrived. Both can be correct and still show different revenue for the same channel.

## How big a gap is normal?

There's no official number, so it's better to work out your own. Here's a made-up example for a small SaaS, comparing the same month:

| | Amount |
|---|---|
| Stripe, all successful payments | $10,000 |
| Less renewals | $5,500 |
| Less tax on first payments | $300 |
| **What GA4 could have seen** | **$4,200** |
| What GA4 recorded | $3,570 |
| Real gap | $630, or 15% |

At first this team thought they were missing 64%. The true figure was 15%, which fits blocked scripts and declined cookies. We'd look for a bug only if that last line moved a lot from one month to the next, or climbed past a quarter or so.

Once you know your usual gap, leave it alone. A steady 15% affects most channels in a similar way, so the ranking is still useful.

## If you need the numbers to agree

Sometimes "close enough" won't do, for example when you're deciding which channel to drop. In that case the revenue should come out of Stripe itself, with the traffic matched to it.

That's how PulseARR works, and we make it, so we're hardly a neutral voice here. It reads subscriptions from Stripe and attaches each customer to their first visit. A blocked script can still hide where somebody came from, and that customer is listed as unknown. The revenue is counted either way, because it never depended on a browser. If you take payments outside Stripe, it won't help, and a [revenue attribution tool](#best-revenue-attribution-software) with more connections would suit you better.

## FAQs

### Should GA4 revenue match Stripe exactly?

No. A store with one-time sales might get within 10 or 15 percent. A subscription business will be much further apart until you take renewals out of the comparison.

### Why is GA4 revenue higher than Stripe?

Usually it's refunds that were never sent, duplicate events or tax included in the amount. Check duplicates first, since that's the only one that means something is broken.

### Which number should I report to investors?

Use Stripe, or a subscription tool that reads from it. GA4 is for comparing marketing channels, and it was never meant to be your accounts.

### Does GA4 include failed payments?

It can. If your event fires when someone presses the pay button, every declined card is counted as a sale. Fire it only after Stripe confirms the payment.

## Your next ten minutes

Export last week from Stripe, take out the renewals and compare again. If you've had customers for a while, that one step often explains most of the difference, and what's left may be small enough to stop worrying about. If you'd prefer to see revenue that starts in Stripe, you can [look around the PulseARR demo](https://app.pulsearr.com/demo) first and decide afterwards.
