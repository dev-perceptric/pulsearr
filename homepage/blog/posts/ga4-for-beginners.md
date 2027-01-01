---
title: Why Is GA4 So Confusing? 7 Reports to Know
description: GA4 for beginners: the seven reports a founder really needs, the exact menu path for each, what to read in them and a 15-minute weekly routine.
publish: 2027-01-31T07:52:00-05:00
---

GA4 is confusing because it was built for everyone at once: shops, banks, mobile games and your three-person SaaS. You're looking at a cockpit when you wanted a speedometer.

You can safely ignore most of it. Seven reports answer nearly everything a founder needs, and after about two weeks of using only those, the rest stops feeling so noisy. Below you'll find the menu path for each one, the column worth reading, and the mistake that's easiest to make there.

## Three words to learn first

Most of the confusion comes from vocabulary, so let's settle it now.

- **Event:** anything that happens. A page view, a scroll and a click are all events.
- **Session:** one visit. It ends after [30 minutes with no activity](https://support.google.com/analytics/answer/9191807).
- **Key event:** an event you've marked as important, such as a sign-up. GA4 used to call these conversions.

There's one more source of trouble, and it catches almost everyone. Google offers two different menus, and the one you get depends on a question you answered during setup. If you chose [baseline reports](https://support.google.com/analytics/answer/12924233), you'll see **Life cycle**, with Acquisition, Engagement, Monetization and Retention below it. If you picked a goal such as "generate leads", you'll see **Business objectives** instead, with different headings over some of the same reports.

So if a path below isn't in your menu, nothing is broken. You can bring Life cycle back yourself: open **Reports**, click **Library** at the bottom left, find the Life cycle collection, open its menu and choose **Publish**. You need the Editor role to see Library.

## The 7 reports

### 1. Realtime: is it working?

**Path:** Reports > Realtime

Use this one on the day you install GA4, and after any change to your website. Open your own site on your phone, and you should appear within a minute or so.

**Read:** active users in the last 30 minutes, and the list of events.

**Easy mistake:** using it to judge a launch. Google says Realtime does only [limited work on where people came from](https://support.google.com/analytics/answer/9271392), so wait a day or two before you look at sources.

### 2. Traffic acquisition: where do visits come from?

**Path:** Reports > Acquisition > Traffic acquisition

This will probably be your home page. Each row is a channel, such as Organic Search, Direct, Referral or AI Assistant.

**Read:** Sessions, and then Key events beside it. A channel with fewer visits and more sign-ups deserves your attention.

**Easy mistake:** stopping at the channel. Click the small arrow beside "Session primary channel group" and switch to **Session source / medium**. Now "Referral" turns into the names of the websites that linked to you, which you can do something about. If the channel names are new to you, we explain each one in [how to read a traffic sources report](#website-traffic-sources).

### 3. User acquisition: how did people first find you?

**Path:** Reports > Acquisition > User acquisition

It looks nearly the same as the last report, and it answers a different question. Here, each person is filed under the channel that brought them the *first* time, and that [never changes](https://support.google.com/analytics/answer/11080067).

Here's a made-up visitor who shows why you need both. Ana finds you through Google on Monday, clicks a link in your newsletter on Thursday and signs up. Traffic acquisition lists one visit from search and one from email, with the sign-up on email. User acquisition puts Ana and her sign-up under search.

**Read:** New users, by channel.

**Easy mistake:** comparing it with Traffic acquisition and assuming one must be wrong.

### 4. Landing page: what do people see first?

**Path:** Reports > Engagement > Landing page

A landing page here means the first page of a visit, whatever it is. Your most popular one may be a two-year-old blog post.

**Read:** Sessions, and key events for each page. To see where a page's visitors came from, press the plus sign next to the first column and add Session source / medium.

**Easy mistake:** ignoring a row called "(not set)". It usually means a visit had no page view in it, and there are [a few ways to fix that](#ga4-not-set).

### 5. Pages and screens: what do people read?

**Path:** Reports > Engagement > Pages and screens

This counts every page in a visit, so it's the one to open when you wonder whether anyone reads your pricing page.

**Read:** Views and Average engagement time, which is the time your page was actually on screen.

**Easy mistake:** treating a short time as a failure. Twenty seconds on a contact page is a good result.

### 6. Events: did they do the thing?

**Path:** Reports > Engagement > Events

You'll see a list of every event and how often it happened. Look for your sign-up event. If it's missing, this is the day to add one, because reports 2, 3 and 4 are far more useful when they have sign-ups in them.

To mark an event as important, go to **Admin**, then **Events** under Data display, and switch it on as a key event. Google's guide covers [creating one without code](https://support.google.com/analytics/answer/12844695), based on your thank-you page's address.

**Easy mistake:** marking ten things as key events. Choose one or two. If everything is important, the column tells you nothing.

### 7. Google Organic Search Queries: what did they search for?

**Path:** Reports > Search Console > Queries

This one needs a small bit of setup, and it's worth it. Link Search Console in **Admin > Search Console links**, then publish the Search Console collection from **Library**, because Google [leaves it hidden at first](https://support.google.com/analytics/answer/10737381).

**Read:** impressions, clicks and average position. A phrase with many impressions and few clicks is a page that could use a better title.

**Easy mistake:** expecting to see which search brought a particular customer. Google doesn't share that link.

## Four settings to change once

You can do all of these in ten minutes, and each one saves you a headache later.

| Setting | Where | Why |
|---|---|---|
| Keep data for 14 months | Admin > Data settings > Data retention | It's often set to 2 months, and older detail disappears from explorations |
| Leave out your own visits | Admin > Data filters | On a small site, you may be your own top visitor |
| Link Search Console | Admin > Search Console links | It adds report 7 |
| Check your time zone and currency | Admin > Property settings | They decide what "yesterday" means |

The first one matters most, because deleted data can't come back. The second has a few steps of its own, and we go through them in [how to exclude your own visits](#exclude-internal-traffic-ga4).

## A 15-minute weekly routine

Pick one morning a week and compare the last 28 days with the 28 days before. Short periods jump around too much on a small site.

1. **Traffic acquisition, 5 minutes.** Which channel grew or shrank the most? Switch to source / medium to find the reason.
2. **Landing page, 5 minutes.** Is there a page with lots of visits and no sign-ups? That's your next page to improve.
3. **Events, 2 minutes.** Are sign-ups still being recorded? A sudden zero usually means a broken tag.
4. **Write one sentence, 3 minutes.** For example: "Search is up 20% because of the pricing guide, so we'll write another one." A sentence like that is worth more than a screenshot.

If you use an AI app such as Claude, Google has an [official MCP server for Analytics](https://developers.google.com/analytics/devguides/MCP), which lets you ask these questions in plain words. It takes some technical setup.

## What GA4 won't tell you easily

It won't tell you which channels bring customers who keep paying. GA4 sees what happens on your website, and a subscription lives in your billing tool.

You can send it purchases with some code. Or you can use a tool that reads the payments itself. We make one, PulseARR, for SaaS teams on Stripe. It has far fewer reports than GA4, which for some people is the attraction. If you're after something lighter for traffic alone, have a look at the other [Google Analytics alternatives](#best-google-analytics-alternatives) too.

## FAQs

### Is GA4 hard to learn?

The whole thing is, yes. The part you need isn't. Most people are comfortable with Traffic acquisition and Landing page after a few weekly sessions.

### Why did Google change Google Analytics?

GA4 measures websites and apps in the same way, using events. The older version, Universal Analytics, was built around website sessions. Google shut down access to it [in July 2024](https://support.google.com/analytics/answer/11583528).

### Where did bounce rate go?

It's still there as the opposite of engagement rate. An editor can add it to a report with the pencil icon, under Metrics. A visit counts as engaged if it lasts 10 seconds, has a key event or includes two page views.

### How long before I see data?

Realtime works within minutes. The other reports usually take a day, and Google says processing [can take up to 48 hours](https://support.google.com/analytics/answer/11198161).

## One small thing to do today

Change data retention to 14 months, then bookmark Traffic acquisition and use it as your way in. Skip the GA4 home screen for now. If you're curious what a smaller dashboard feels like, you can [click through PulseARR's sample account](https://app.pulsearr.com/demo) and see which of the two you'd rather open on a Monday.
