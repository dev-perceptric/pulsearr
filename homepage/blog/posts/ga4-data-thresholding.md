---
title: GA4 Data Thresholds and Sampling Explained
description: Why GA4 reports hide rows or show estimates: thresholds, sampling and the (other) row explained, how to tell which one you have, and how to fix each.
publish: 2027-02-15T14:22:00-05:00
---

You filter a report down to sign-ups from one country, and the table comes back empty. You know there were four, because you remember the emails. Where did they go?

Most likely GA4 hid them on purpose. This is called **thresholding**: when a report could reveal something about a small group of people, Google leaves those rows out. Its better-known cousin, **sampling**, is different. There, GA4 had too much data and estimated the answer from a part of it. Small websites run into the first one. Large websites run into the second.

## How to tell which one you have

Look at the small icon near the top of the report, next to its title. It's called the data quality indicator, and clicking it tells you what happened.

| What you notice | What it is | Who it happens to |
|---|---|---|
| Missing rows, and a message about "minimum aggregation thresholds" | Thresholding | Small sites, and narrow filters |
| A message with a percentage of the data used | Sampling | Sites with many millions of events |
| A row named "(other)" | Too many different values | Sites with lots of unique page addresses |
| Yesterday looks low | Data is still being processed | Everyone |

If you have the last one, wait. Google allows itself [24 to 48 hours](https://support.google.com/analytics/answer/11198161) to finish a day.

## Thresholds: why rows disappear

Say only one person from Iceland visited last week, and your report also shows age and gender. You'd now know something personal about a real human being. So Google holds the row back until enough people share it.

According to [Google's help page](https://support.google.com/analytics/answer/9383630), this can happen in two cases:

1. **The report uses demographic data,** such as age, gender or interests, or an audience built from them.
2. **The report includes search queries,** and too few people used a given one.

There's a third place to look. If your property recognizes people by User-ID, which is a code you send when somebody signs in, Google notes that the reporting options that use it are [subject to thresholds](https://support.google.com/analytics/answer/10976610) too.

How many people is "enough"? Google doesn't say. You'll find exact figures on other websites, but the help page gives none, and you can't change the setting.

### What it does to a small site

Here's a made-up week to show why this hurts when you're small. Let's pretend the cutoff is 10 people, which is our number and not Google's.

| Country | Real users | What the report shows |
|---|---|---|
| United States | 64 | 64 |
| Germany | 22 | 22 |
| Canada | 9 | Hidden |
| France | 7 | Hidden |
| Spain | 6 | Hidden |
| Nine others | 17 | Hidden |
| **Total** | **125** | **86** |

Nearly a third of the visitors are gone from the table. A site with a hundred times the traffic would have 900 Canadians and lose almost nothing. It's the same rule, and it costs a small team far more.

### How to get the rows back

Try these in order, from easiest to hardest.

**Widen the dates.** Going from 7 days to 90 often does it, because each row collects more people. This is also Google's first suggestion.

**Take out the sensitive column.** Remove age, gender, interests or any audience based on them. If the rows come back, you've found the cause.

**Ask a broader question.** Swap city for country, or a single page for a group of pages.

**Change how GA4 recognizes people.** Go to **Admin**, then **Data display**, then **Reporting identity**, and choose **Device-based**. GA4 then counts browsers and ignores User-ID. It doesn't change what's collected and you can switch back whenever you like, so it's safe to try. The cost is that one person on a phone and a laptop counts as two.

**Export the raw events to BigQuery.** Thresholds belong to GA4's reports, and the export gives you events. Google does warn that the two [may not match](https://support.google.com/analytics/answer/9383630), since some signed-in data isn't exported.

## Sampling: when the answer is an estimate

Sampling is like tasting a spoonful of soup to judge the pot. It works well when the pot is stirred.

On free properties, GA4 may start sampling when a question needs [more than 10 million events](https://support.google.com/analytics/answer/13331292). Analytics 360, the paid version, goes up to a billion.

Will you reach that? Multiply it out. A site with 50,000 visits a month and 8 events per visit has 400,000 events a month. Even a full year is 4.8 million, so that site could look back over its whole history and still be under half the limit. If you run a young SaaS, you can probably cross sampling off your list of worries.

When you do see it, check the percentage. At 80%, the result is fine for nearly any decision. At 5%, be careful with the small rows. Suppose the sample holds 3 sign-ups from a channel. GA4 would report about 60, and one more or one fewer person in the sample would have made it 40 or 80.

To reduce it, shorten the date range and add up the pieces. Four quarters, looked at one by one, each need a quarter of the events. Be careful with user counts there, though, since someone who visited in two quarters would be counted twice.

## The "(other)" row

GA4's tables can only hold so many different rows. When a column has more than [500 different values in a day](https://support.google.com/analytics/answer/13331684), Google calls it high-cardinality, and the extra values may be swept together into one row called "(other)".

The usual culprit is page addresses with something unique in them. If each customer has a page such as `/invoice/83121`, then you have thousands of pages that are each visited once.

The fix is to send a tidier address. (If the row says "(not set)" instead, that's [a different problem](#ga4-not-set).) Report `/invoice/` for all of them, and the problem goes away at the source. Standard reports also cope better than explorations with a lot of custom columns, so it can help to go back to the built-in one.

## Small differences that are nothing to fix

Two more things can make you doubt your numbers, and both are normal.

Even in a full report, GA4 estimates user and session counts with a shortcut. Google says it's [usually within 1%](https://support.google.com/analytics/answer/13331292). So 1,204 in one report and 1,211 in another is the same answer.

GA4 may also include modeled visitors, which are an estimate of the people who declined cookies. Only larger sites qualify, and it's used with the "Blended" identity setting. If you'd like to see observed visitors only, choose "Observed" in the same place as before.

## What to do if you're small

You can't grow your way out of a threshold this week. But you can change how you work so that it stops mattering:

- **Look at 28 or 90 days.** With 10 sign-ups a week, a 7-day report is mostly noise anyway, even without hidden rows.
- **Keep one standard report with no demographics in it.** That's the one to trust for totals.
- **Count customers somewhere else.** With a few dozen customers, every single one matters, so the count should come from your database or your billing tool. Hiding one row out of ten is a big error when those rows are paying you.

That last point is where a smaller tool can help. Some website analytics tools don't collect age or gender at all, so they have less reason to hide rows. You'll find several among these [Google Analytics alternatives](#best-google-analytics-alternatives). PulseARR, which we make, is one for SaaS teams on Stripe. It lists each visitor and customer one at a time, so a channel that brought a single customer still has its own row. It doesn't report age, gender or interests, so GA4 remains the place for those.

## FAQs

### Can I turn off data thresholds in GA4?

No. They're set by Google. You can only make them less likely, by using longer dates, fewer demographic columns or the device-based identity.

### Do thresholds delete my data?

No. The events are still stored, and they come back into view once the report covers enough people.

### Why do my totals differ from the rows added together?

Hidden rows may be missing from the table. User counts also don't add up by nature, because one person can appear in two rows, for example after visiting from two channels.

### Does Analytics 360 remove thresholds?

Nothing on Google's page says it does. What 360 raises is the sampling limit, along with other quotas.

## A two-minute test

Open the report that bothered you and change the dates to the last 90 days. Then check the icon at the top again. If the message is gone, save that view and make it your default. And if individual customers are what you were looking for all along, [our demo's visitor list](https://app.pulsearr.com/demo) shows what it's like to see them one by one.
