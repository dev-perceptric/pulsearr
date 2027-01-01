---
title: What Does "(not set)" Mean in GA4? How to Fix It
description: Find out why GA4 shows (not set) in traffic, landing page, Google Ads and event reports, with the likely cause for each one and the steps to fix it.
publish: 2027-02-18T20:36:00-05:00
---

"(not set)" means GA4 had a box to fill in and nothing to put there. It's a blank with a name. The visit or event was real, and one detail about it never arrived.

Whether you should care depends on which column it's in and how big it is. A row with 1% of your sessions is normal, and you can leave it. If it's 15% of your traffic sources, something in the setup needs a look. Find your report in the table, then jump to that section.

| Where you see it | Most likely cause |
|---|---|
| Session source / medium | The Google tag starts too late, or a consent setup problem |
| Campaign | A link has some UTM tags and not others, or has none |
| Landing page | A session with no page view in it |
| Google Ads reports | Ads isn't linked, or auto-tagging is off |
| Your own custom column | It's less than a day old, or the event doesn't send it |
| Source / medium beside a normal event | Nothing's wrong |

## In Session source / medium

This is the one worth fixing first, because it hides where people came from. These visits also end up in the **Unassigned** channel.

GA4 works out a visit's source when the visit begins, from an event called `session_start`. If that event is missing, so is the source. Google names [two ways this happens](https://support.google.com/analytics/answer/13504892).

**Your tag fires too late.** This is common with Google Tag Manager. If another event goes out before the main Google tag has loaded, the session has no proper start. To fix it:

1. Open Tag Manager and click **Tags**, then your Google tag.
2. Click the **Triggering** box.
3. Press the plus sign and choose **Initialization - All Pages**.
4. Remove the old trigger, which is often "All Pages".
5. Save, then publish the container.

**Your consent banner sends the wrong command.** Google's consent mode has a `default` command for when the page opens, and an `update` command for after the visitor has chosen. Some setups use `default` for both, and then the start of the session gets lost. It looks like this when it's right:

```js
// Before the visitor has chosen
gtag("consent", "default", { analytics_storage: "denied" });

// After they click Accept
gtag("consent", "update", { analytics_storage: "granted" });
```

If a banner tool does this for you, look for an update or a GA4 template before you change any code.

A few of these visits may also come from your own server. Events sent that way without a session attached can't inherit a source.

## In Campaign

Most visits have no campaign, so this isn't always a fault. Someone who types your address didn't click one.

It is a fault when the source is filled in and the campaign isn't. That means a link has been tagged halfway:

```
https://example.com/?utm_source=newsletter&utm_medium=email
```

Google suggests [always using three tags](https://support.google.com/analytics/answer/10917952): source, medium and campaign. Here's the same link done properly:

```
https://example.com/?utm_source=newsletter&utm_medium=email&utm_campaign=june-update
```

Old links can't be fixed after the click, so correct the template they come from. It also helps to write every tag in lowercase, because GA4 treats `Email` and `email` as two different things. Our guide to [UTM parameters](#utm-parameters) has a naming system you can copy.

## In Landing page

A landing page is the first page of a visit. So if a session never had a page view, GA4 has no page to name.

How can that be? The most common story goes like this. Someone opens your site, goes to lunch and leaves the tab open. After 30 minutes the session ends. They come back, scroll a little and close the tab. The scroll starts a new session, but no page was loaded, so the landing page is "(not set)".

You can't stop people from having lunch, so a few percent here is fine. If you see more, check these:

- **A page view that's been turned off.** Someone may have added `send_page_view: false` without sending page views another way.
- **A single-page app.** If your site changes pages without reloading, the later views might not be counted. We cover that in [tracking single-page apps](#single-page-application-analytics).
- **Events from your server.** They belong to a session and have no page.

To see which it is, add **Session source / medium** as a second column. If the rows are spread over all sources, it's probably idle tabs. If they come from one source, follow that one.

## In Google Ads reports

Google lists four reasons here:

1. Your Ads account and GA4 aren't linked. Check **Admin**, then **Google Ads links**.
2. Auto-tagging is off in Google Ads. This is what adds a click ID, called `gclid`, to each ad link.
3. Another Ads account is promoting your site, perhaps an agency's or an old one, and that one isn't linked.
4. Your ad links have hand-made UTM tags that are incomplete.

There's a sneaky fifth cause. Some websites redirect visitors and drop everything after the `?` on the way. To check, open your own page with `?gclid=test` at the end. If that part disappears from the address bar, ask your developer to keep it through the redirect.

## In a custom dimension

A custom dimension is a column you've made yourself, such as "plan" or "author".

**Give it a day.** Values show as "(not set)" for about 24 hours after you register it.

**It won't fill in the past.** Events from before then weren't saved with that column, so older dates stay blank.

**Not every event carries it.** If you send `plan` only with `sign_up`, then every other event has no plan. That's correct. Filter your report to the `sign_up` event and the blanks will go.

**Check the spelling.** `plan_name` and `planName` are two different parameters.

## When it isn't a problem

If you put "Source" next to an ordinary event such as `page_view`, you'll see "(not set)" all over the place. Columns without "Session" or "First user" in front of them only work for key events, and Google says they're [blank for everything else](https://support.google.com/analytics/answer/11080067). Switch to **Session source** and the report fills in.

You might also meet two lookalikes. "(data not available)" is a different message, and Google says there's usually nothing you can do about it. "(direct) / (none)" means GA4 knows the visit had no source, which is an answer in its own right. We explain that one in [what direct traffic is](#direct-traffic).

## How to find the cause in ten minutes

If you're still unsure, build a small table that does the detective work.

1. Open **Explore** and choose **Free form**.
2. Put **Session source / medium** in Rows.
3. Add a filter so that row matches exactly `(not set)`.
4. Use **Sessions** and **Event count** as the values.
5. Now swap in these columns one at a time: **Event name**, **Browser**, **Country**, **Hostname**, **Date**.

Each one rules something in or out:

| What you find | What it points to |
|---|---|
| It began on one date | A change to your site or Tag Manager that day |
| Mostly European countries | The consent banner |
| One hostname | A subdomain with its own, different setup |
| One event name | That event fires before the main tag |
| An even spread | Normal leftovers, so you can stop here |

Here's an example with made-up numbers. A team has 9,000 sessions, of which 1,260 are "(not set)", or 14%. By date, it jumped from 2% to 14% on March 3. By country, 80% is from Europe. They had switched to a new cookie banner on March 3. That's ten minutes of looking, and now there's one specific thing to fix.

## FAQs

### How much "(not set)" is normal?

Google doesn't give a figure. We'd leave it alone below about 5% and look into it above 10%, or whenever it jumps suddenly.

### Can I remove "(not set)" from old reports?

You can filter it out of view, but GA4 doesn't fill in past data. A fix works from the day you make it.

### Is "(not set)" the same as Unassigned?

They're related. "(not set)" is a missing detail. Unassigned is a channel for visits that fit none of GA4's rules, and a missing source is one way to land there.

### Does "(not set)" mean bots are visiting?

Sometimes. Basic bots can send events that lack the usual details. If the rows come with zero engagement and one odd country, that's a fair guess.

## Fix one thing, then wait three days

Change a single setting at a time, note the date and look again three days later. If you change four things on the same afternoon, you'll never find out which one worked. And once your sources are clean, you can ask what each one brings in. Our [demo account](https://app.pulsearr.com/demo) shows one way that can look for a SaaS, with new revenue beside each source. It's our own tool, PulseARR, and it lists customers it can't trace under "Unknown", so you can always see the size of the gap.
