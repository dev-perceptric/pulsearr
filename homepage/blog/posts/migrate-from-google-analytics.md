---
title: How to Switch From Google Analytics Without Losing Data
description: Move off Google Analytics safely: export your history first, run both tools for a month, compare them fairly, then remove the old tag for good.
publish: 2027-02-04T19:23:00-05:00
---

The safe way to leave Google Analytics takes about five weeks, and almost all of that is waiting. You save your old data, add the new tool, let both run for a month and then take the old tag out. Nothing gets deleted until the very end.

Most of the regret we'd expect comes from doing it in the wrong order. Once a visit has gone unrecorded, no tool can bring it back, and once the old reports are gone, so is last year's comparison. So go slowly at the start, and the rest is easy.

## The plan in one table

| When | What you do | Time needed |
|---|---|---|
| Day 1 | Check what depends on GA4 | 30 minutes |
| Day 1 | Export your history | 1 to 2 hours |
| Day 2 | Add the new script, keep the old one | 30 minutes |
| Weeks 1 to 4 | Let both run | 5 minutes a week |
| Week 5 | Compare, then decide | 1 hour |
| Week 5 | Remove the GA4 tag | 15 minutes |
| A year later | Delete the old property, if you like | 2 minutes |

## Step 1: Find out what depends on GA4

Before you touch anything, look at what would stop working.

Open **Admin** in GA4 and check the product links. Google Ads is the big one. If your campaigns bid on key events that come from GA4, [removing GA4 removes their goal](https://support.google.com/analytics/answer/9267568). You can measure those conversions with Google Ads' own tag instead, but set that up first and let it run.

Then ask around. Someone may have a Looker Studio report, a monthly slide or an agency login that relies on it. A short message to the team now is kinder than a surprise later.

If Google Ads is most of your marketing, keeping GA4 for that job and adding a second tool for everything else may be wiser than switching. That's a perfectly good ending to this project.

## Step 2: Save your history

GA4 has three ways out, and they suit different needs.

### The quick way: download your main reports

Open a report, click the share icon at the top right and choose **Download File**. You can take a PDF, a CSV or a Google Sheet, and a file can hold [up to 100,000 rows](https://support.google.com/analytics/answer/9317657).

For a small site, these six are usually enough:

1. Traffic acquisition, by session source / medium
2. User acquisition, by first user source / medium
3. Landing page
4. Pages and screens
5. Events
6. Demographic details, by country

Save each one by month. If you download two years as a single table, you'll know that search brought 40,000 visits and never know when. Twelve monthly files take longer, and they're the ones that let you say "this March was better than last March".

**Name them so you can find them,** for example `2026-03-traffic-acquisition.csv`.

### The thorough way: BigQuery

BigQuery is Google's data warehouse, and GA4 can send it every raw event. It's the most detailed copy you can have. But there's a catch: it collects from the day you connect it, with data [starting within about 24 hours](https://support.google.com/analytics/answer/9823238). It isn't a way to rescue the past.

It's still worth doing if you have a data person and a month to go. Be careful with the free version, though. The BigQuery sandbox [deletes tables after 60 days](https://cloud.google.com/bigquery/docs/sandbox), which is the opposite of what you want here. You'd need to turn on billing to keep them.

### The middle way: import into the new tool

Some tools can read your GA4 history and show it beside the new numbers. Plausible, Fathom, Matomo and Simple Analytics all offer a Google Analytics import. If years of trends matter to you, let that guide your choice of tool.

Imported history is a summary. You'll get totals by page, source and country, and you usually can't combine them afterwards, so "visitors from Germany who read the pricing page" won't work for old dates.

## Step 3: Set up the new tool beside the old one

Add the new script and leave GA4 alone. Two analytics scripts can run on one page without upsetting each other.

A few things are worth doing in the first hour:

- **Put it everywhere GA4 was.** It's easy to forget the blog, the help center or the app, as they often have their own templates.
- **Recreate only what you use.** List the key events you looked at in the past three months. You may find it's two, out of fifteen.
- **Leave out your own visits** in the new tool as well, or the comparison starts off crooked.
- **Check your cookie banner.** If the new tool uses cookies, it belongs in there. If it doesn't, ask whoever handles privacy for you what that changes.

Keep your UTM tags exactly as they are. They're ordinary labels in the link, and nearly every analytics tool reads them.

## Step 4: Wait a month

A month gives you four of each weekday and, with luck, one newsletter and one slow week. You need that variety to see how the tools differ.

Check once a week that both are still counting. That's all. If you compare daily, small differences will look like emergencies.

## Step 5: Compare them fairly

The totals won't match, and they aren't supposed to. Tools disagree about what a visitor is, which bots to ignore and when a visit ends. Blocked scripts add to it. So what you're checking is whether the two *agree on the story*.

Here's a made-up month to show how to read it:

| Source | GA4 sessions | New tool visits | Difference |
|---|---|---|---|
| Google | 4,200 | 4,620 | +10% |
| Direct | 2,100 | 2,370 | +13% |
| Newsletter | 800 | 870 | +9% |
| LinkedIn | 300 | 335 | +12% |
| Partner site | 250 | 90 | -64% |

Four rows are about 10% higher, which could easily be fewer blocked visits. The order is the same, so that's a pass. The last row is the one to investigate. Something specific is happening there, maybe a redirect that drops the label, and you'd want to find it before you trust either number.

**A simple pass mark:** the top five sources come in the same order, the top ten pages are mostly the same, and no single row is off by more than about 30% unless you know why.

Write the usual difference down. "The new tool counts about 10% more visits" will save somebody an hour of worry next spring, when they compare the years.

## Step 6: Remove the tag

When you're happy, take GA4 off your site. Look in all the places it could be: the page template, Google Tag Manager, a WordPress plugin, or your site builder's settings. Then open your site, view the page source and search for `G-` followed by your ID.

While you're there, update your privacy policy and cookie banner so they describe what's really running.

Don't delete the GA4 property yet. The standard reports stay readable after data stops coming in, so you can look things up for as long as Google keeps them. The detailed data behind explorations does expire, [after 14 months at most](https://support.google.com/analytics/answer/7667196) on the free version. Once a full year has passed, you'll have last year's numbers in the new tool and you can let the old one go.

## Which tool should you move to?

Choose by the reason you're leaving.

| Why you're leaving | What to look for |
|---|---|
| GA4 is too complicated | A one-page tool such as Plausible or Fathom |
| You want fewer cookies | One of the [cookieless analytics tools](#best-cookieless-analytics-tools) |
| You want to own the data | A tool you can [host yourself](#best-self-hosted-analytics-tools) |
| You can't see what channels earn | A tool that reads your payments |

PulseARR, which we make, belongs in that last row. It shows new MRR by channel for SaaS companies on Stripe. Two things to know before you plan around it: it can't import your Google Analytics history, so you'd follow the download route above, and it does use cookies.

## FAQs

### Can I get my old Universal Analytics data back?

No. Google closed off access [in the week of July 1, 2024](https://support.google.com/analytics/answer/11583528) and said data that hadn't been exported would be permanently deleted. If you exported it back then, keep that file safe.

### Will switching analytics hurt my SEO?

Analytics tools don't affect your rankings, as they only watch. Keep Google Search Console connected, because that's separate from GA4 and holds your search data.

### How long should I run both tools?

A month is enough for most sites. If you have fewer than about 1,000 visits a month, try two, because small numbers bounce around.

### Do I lose my GA4 data if I remove the tag?

No. Removing the tag stops new data. What was already collected stays until it expires or someone deletes the property.

## Do the export this week

Even if you never switch, those six files are worth having. They take an hour or two, they belong to you, and every later step becomes safer. If revenue is the reason you're looking around, [PulseARR's demo](https://app.pulsearr.com/demo) will show you quickly whether it answers the question GA4 couldn't.
