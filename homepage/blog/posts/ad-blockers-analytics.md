---
title: How Ad Blockers Affect Your Analytics
description: Ad blockers hide real visitors from your reports. See how many people use them, how to work out your own gap in 15 minutes, and what you can do about it.
publish: 2027-02-19T08:56:00-05:00
---

If 100 people signed up last month and your analytics only saw 85 of them, the other 15 didn't vanish. They probably use an ad blocker, and many ad blockers stop analytics scripts as well as ads.

That gap could be tiny or huge, depending on your audience. The published figures run from under 10% for a food blog to nearly 60% for a post that went around among developers. So an average won't help you much. Your own number will, and you can work it out in about 15 minutes.

## What an ad blocker does to your data

Most blockers work from public lists of addresses. When a page tries to load something from a listed address, the blocker stops it. One of the most widely used lists, [EasyPrivacy](https://easylist.to/easylist/easyprivacy.txt), is all about trackers. It names Google Analytics and Google Tag Manager, and plenty of smaller and more private tools too, including Plausible, Fathom, PostHog and DataFast.

If the script doesn't load, that visit never happened as far as your report goes. There's no row called "blocked". You only see a smaller total.

There's a milder version, too. Some browsers let the script run and shorten how long its cookies last, or remove the click ID from a link. Then you still see the visit, but the person looks new each time, or you can't tell where they came from.

## How many people use one?

Here are the best sources we found, with their dates and their limits.

| Source | What it found | Keep in mind |
|---|---|---|
| [eyeo's 2026 report](https://eyeo.com/wp-content/uploads/2026/05/eyeo_2026-ad-blocking-report.pdf) | 1.1 billion people in late 2025, about 30% of internet users | eyeo makes ad-blocking software |
| [GWI survey, via Backlinko](https://backlinko.com/ad-blockers-users) | 29.5% use one at least sometimes (Q2 2025) | People describe their own habits |
| [Plausible's test](https://plausible.io/blog/google-analytics-adblockers-missing-data) | 58% of visitors to one tech article blocked Google Analytics (August 2021) | Plausible competes with Google, and it's a single site |
| [Orbit Media's study](https://www.orbitmedia.com/blog/inaccurate-google-analytics-traffic-sources/) | About 11% of traffic missing on sites with no cookie banner (July 2025) | 33 accounts, all causes together |

You might wonder how 30% of people can use a blocker while only 11% of traffic goes missing. Not every blocker stops analytics, some only work on one device, and the global average includes countries you may never sell to. eyeo says use in richer countries has gone *down* 14% since 2023.

**Your audience matters most.** In Plausible's test, 88% of Firefox visitors were missing from Google Analytics, compared with 50% on Chrome. Computers were blocked more often than phones, at 68% against 50%. If you sell to developers on laptops, expect a larger gap than a bakery would have.

## Work out your own gap in 15 minutes

You need something that can't be blocked, to compare with. Your own database is perfect, because a sign-up is saved on your server whatever the browser does.

1. Pick last month.
2. Count the new accounts in your database. Leave out tests and your own team.
3. Count the sign-up event in your analytics for the same dates and the same time zone.
4. Use this formula:

```
gap = 1 - (sign-ups in analytics / sign-ups in your database)
```

With our example, 1 - (85 / 100) = 0.15, so 15% are missing.

You can do it with new customers in Stripe as well, but use sign-ups if you have more of those. Small numbers jump around. With 20 sign-ups, one person is 5 points.

### Find out who's missing

One total hides the interesting part. If you store the browser with each sign-up, split it up. Here's a made-up example:

| Browser | In the database | In analytics | Gap |
|---|---|---|---|
| Chrome | 60 | 54 | 10% |
| Safari | 25 | 23 | 8% |
| Firefox | 15 | 8 | 47% |
| **All** | **100** | **85** | **15%** |

Firefox users are only 15% of the sign-ups, and nearly half of the missing ones.

### Make sure it's really blocking

A few other things look the same from a distance:

- **Your cookie banner.** If the gap is mostly in Europe, people are declining.
- **A missing tag.** If one page or plan has no events at all, somebody forgot the script there.
- **Sign-ups that don't happen on your site.** People invited by a colleague, or added through an API, never saw your page.

The rough test is the spread. Blocking touches every page and every country a little. Mistakes tend to gather in one place.

## Does it change your decisions?

Often, it doesn't. If every source loses about 15%, the order stays the same and you'd choose the same channel.

It gets dangerous when the loss is uneven. Here's a made-up comparison:

| Source | Real visitors | Share blocked | What you see |
|---|---|---|---|
| Hacker News | 2,000 | 55% | 900 |
| LinkedIn | 1,200 | 10% | 1,080 |

Your report says LinkedIn sent more people. In truth, Hacker News sent two thirds more. So if you sell to technical people, treat sources such as Hacker News, GitHub and Reddit as bigger than they look.

Revenue is another case where the gap hurts. Missing 15% of visitors blurs a chart. Missing 15% of customers means you don't know where some of your income came from.

## What you can do about it

### Accept it and label it

For many sites, this is the right answer. Write "about 15% of visitors aren't counted" at the top of your monthly report. Everyone stops arguing about it, and the trend is still good.

### Count the important things on your server

Sign-ups and payments pass through your own server anyway. Count those there, and use analytics for everything before them. Then a blocker can hide the path, and it can't hide the result.

To keep the source as well, read the UTM tags from the address on the first page and save them with the account. That's your own form doing its job, so most blockers leave it alone.

### Serve the script from your own domain

Many tools let you pass analytics through your own website address, so it isn't on any list. It's called a proxy, and it does recover visits.

Think about it before you do it, though. Somebody who installed a blocker told you something about what they want. With a tool that uses no cookies and collects nothing personal, many people find a proxy fair. With a tool that recognizes individuals, it's much harder to defend. A proxy also doesn't change what the law asks of you about consent.

### Ask people

"How did you hear about us?" works in every browser. It won't be perfect, as people forget, but it covers the group you can't measure.

### What we wouldn't do

Please don't lock out people who use a blocker, or nag them about it. You'd turn away real customers to fix a chart.

## How PulseARR handles it

PulseARR is ours, so here's the plain version. It can miss visits too. As of January 1, 2027 our script isn't named on the EasyPrivacy list, but lists change, and some blockers stop every script of this kind.

What isn't affected is the revenue. Subscriptions are read from Stripe directly, so MRR is complete whether or not a visitor was seen. If we can't match a customer to a visit, they're shown under "Unknown". That row tells you how big your gap is, without a spreadsheet.

It only works with Stripe. If that's not you, a tool where your own server reports the visits is worth a look, and our list of [website analytics tools](#best-website-analytics-tools) marks a few that can do it. For GA4 users, we also have a checklist for [when revenue doesn't match Stripe](#ga4-revenue-discrepancy).

## FAQs

### Do ad blockers block Google Analytics?

Many do. Google Analytics is on the common tracker lists. Some blockers only target ads unless you switch on more protection.

### Do cookieless analytics tools get blocked?

Some do, since the lists go by address and don't check whether a tool uses cookies. Several privacy-friendly tools are on them.

### Does Safari block analytics?

Safari doesn't stop analytics scripts by default. It does [delete cookies set by scripts](https://webkit.org/tracking-prevention/) after seven days without a visit, so returning people can look new.

### Can I see how many visitors use an ad blocker?

Roughly. Developers can check whether a test file named like an ad was loaded. Comparing sign-ups with your database is simpler, and it measures what you care about.

## Put a number on it today

Take last month's sign-ups, do the one-line sum and write the result somewhere your team will see it. Repeat it every three months, as it takes five minutes the second time. If your gap is small, you can stop worrying. If it's large, start by counting sign-ups and payments outside the browser. You can see how we handle customers without a known source in [the PulseARR demo](https://app.pulsearr.com/demo).
