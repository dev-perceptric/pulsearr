---
title: Google Analytics 4 Review (2027): Is GA4 Good for SaaS?
description: A fair GA4 review for SaaS teams: what it does very well, where recurring revenue falls through, what it costs in time and who should pick it.
publish: 2027-02-05T14:53:00-05:00
---

GA4 is a very good product that often gets judged at the wrong job. For Google Ads and detailed traffic analysis it's hard to beat, and it costs nothing. For a SaaS company asking "which channels bring customers who stay?", it leaves most of the work to you.

So our verdict is mixed on purpose. **We'd recommend it to almost any team that runs Google Ads, and we wouldn't rely on it alone for subscription revenue.**

You should know who's talking. We make PulseARR, which some teams use in place of GA4, so we have a reason to be picky. This review is based on Google's website, help pages and developer documentation, checked on January 1, 2027. We haven't run GA4 on our own site for it, so you won't find claims here about how it performed for us.

## GA4 at a glance

| | |
|---|---|
| **Best for** | Teams with Google Ads, and anyone who wants deep reports for free |
| **Price** | Free. The enterprise version, Analytics 360, has no public price |
| **Strongest at** | Ads, custom reports, apps and websites together |
| **Weakest at** | Recurring revenue, ease of use |
| **Setup** | Minutes for traffic, days for a good event plan |
| **Website** | [Google Analytics](https://marketingplatform.google.com/about/analytics/) |

![The features page on Google's website for Google Analytics](images/google-analytics.webp)

## What GA4 does well

### It's really free, and generous

You don't pay for extra visits, websites or teammates. The limits are about depth. For example, a custom exploration looks at [up to 10 million events](https://support.google.com/analytics/answer/11202874) before Google starts estimating from a sample. Most young SaaS companies will never get near that.

### Nothing else works as closely with Google Ads

Link the two, and your campaigns show up with their clicks and costs. You can turn a sign-up into a conversion and let Google's bidding aim for it. If ads are where your money goes, that's reason enough to have GA4 installed.

### You can build almost any report

The Explore section lets you drag in your own rows, columns and filters, and draw funnels or paths. In September 2026 Google added [dashboards](https://support.google.com/analytics/answer/9164320), so a team can keep its main numbers on one screen. If you know what you want to ask, GA4 can usually answer it.

### Your raw data can leave

Every event can be exported to BigQuery, Google's data warehouse. The free version allows [up to a million events a day](https://support.google.com/analytics/answer/9358801). Companies used to pay a lot for this kind of access, and it's a real gift to any team with an analyst.

### It's keeping up with AI search

Since May 2026, visits from ChatGPT, Gemini, Claude and others have had their own AI Assistant channel. In December, Google added a report on how your pages do in AI Overviews and AI Mode, through the Search Console link. For a free tool, it moves quickly.

## Where GA4 falls short for a SaaS

### It doesn't understand subscriptions

This is the big one. GA4 counts purchases. It has no built-in idea of MRR (monthly recurring revenue, what your subscriptions bring in each month), churn or an upgrade.

Picture two made-up channels that each bring ten customers on a $40 plan. After six months, channel A still has nine of them and channel B has three.

| | Channel A | Channel B |
|---|---|---|
| First payments in GA4 | $400 | $400 |
| Customers left after 6 months | 9 | 3 |
| Monthly revenue now | $360 | $120 |

GA4 calls that a tie. You can [send renewals from your server](#ga4-revenue-tracking), but it takes a developer, and the result still isn't an MRR report.

### It takes effort to learn

There are two sets of menus depending on how you answered a setup question, three ways to describe where someone came from, and a long list of reports you'll never need. We wrote a short guide to [the seven that matter](#ga4-for-beginners), because most people need someone to cross out the rest.

### Some of the gaps are by design

GA4 hides rows when too few people are in them, estimates when there's too much data, and fills in for visitors who decline cookies if your site is large enough. Google has sensible reasons for each. For a small site, it does mean a report can look incomplete with no mistake on your side. We cover that in our guide to [thresholds and sampling](#ga4-data-thresholding).

### Detailed history is short

Free properties keep user-level and event-level data for [14 months at most](https://support.google.com/analytics/answer/7667196), and the setting may be on 2 when you first look. Your standard reports aren't affected. Explorations and funnels are. Change it on the first day, because you can't get older data back.

### Cookies and consent need attention

GA4 [uses first-party cookies](https://support.google.com/analytics/answer/11397207), so many sites need a banner in Europe, and everyone who declines becomes harder to measure. Well-known scripts are also a favorite target of ad blockers.

## How GA4 handles attribution

Attribution means deciding which visit gets credit for a sale. GA4 offers three models: data-driven, which is the default, and two versions of last click. Direct visits only get credit when there's nothing else to credit.

Google took away first click, linear and two others in November 2023. First-touch thinking survives in the User acquisition report, which files every person under the channel that first brought them. For a small SaaS that wants to know how people discover it, that report is arguably the most useful one in the product.

Data-driven attribution works out credit from patterns in your own data, and may lean on shared data from other Google customers when yours is thin. It's clever. It's also hard to check, since Google doesn't show you the working.

## What GA4 costs in practice

The bill is zero, so count hours instead. A reasonable first setup for a SaaS looks something like this, and the estimates are ours:

| Task | Time |
|---|---|
| Install and check the tag | 1 hour |
| Plan and add sign-up, trial and purchase events | 4 to 8 hours |
| Settings: retention, internal traffic, referrals | 1 hour |
| Build one report you'll really open | 2 hours |
| Server events for renewals, if you want them | 1 to 3 days |

Without the last row, it's a day or so of work. That's a fair price for what you get. With it, you're building a small piece of software that somebody has to look after.

There's more on the paid version, and on when people outgrow the free one, in our guide to [what Google Analytics costs](#is-google-analytics-free).

## Who should use GA4?

**It's a good fit if:**

- You advertise on Google, even a little.
- You have an app and a website and want them in one place.
- Someone on your team likes building reports.
- You sell one-time products, where a purchase event tells the whole story.

**Look elsewhere, or add a second tool, if:**

- You open it once a month and leave confused. A simpler tool you check weekly will teach you more.
- You need MRR, churn or retention by channel.
- You don't want to use cookies.

For the second case, PulseARR is what we build: it reads Stripe and shows new and churned MRR beside each channel. It's much narrower than GA4. There's no ads connection, no app tracking, no funnels, and it only works with Stripe. We put the two [side by side here](#pulsearr-vs-google-analytics).

## Overall

GA4 deserves its place on most websites. It asks for some patience, it rewards people who plan their events, and it gives away features that other companies charge thousands for. Its blind spot for SaaS is real, though, and it's built in: the most important part of your revenue happens where no analytics tag can see it.

If you already have GA4, we'd keep it. Spend the day setting it up properly, and add something next to it when the question becomes "who stays?"

## FAQs

### Is GA4 better than Universal Analytics was?

It's more flexible, since everything is an event and apps are included. Many people found the older one easier to read. The comparison is only history now, because Universal Analytics was shut down in 2024.

### Is GA4 accurate?

It's good at trends and comparisons, and less good at exact totals. Blocked scripts and declined cookies mean it misses some visits, and a few numbers are estimates.

### Is GA4 enough for a small SaaS?

In the first year, often yes. You'll mainly be looking at traffic and sign-ups, which it does well. The gap opens once you have customers leaving as well as arriving.

### Does GA4 work with Stripe?

Not directly. A developer can send Stripe payments to it as events, or you can use a third-party connector.

## A fair test before you decide

Write down the three questions you most want answered this month. Try each in GA4 and give yourself ten minutes. If you get all three, you have your tool and it's free. If the one about paying customers is where you got stuck, see how [our live demo](https://app.pulsearr.com/demo) handles the same question.
