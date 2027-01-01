---
title: How to Track Single-Page Apps Correctly
description: Single-page apps change pages without reloading, so analytics can miss views or count them twice. Fix both in GA4, Next.js, React Router and Tag Manager.
publish: 2027-03-06T15:03:00-05:00
---

A normal website loads a fresh page each time you click. A single-page app, or SPA, loads once and then swaps the content while you move around. Sites built with React, Vue, Next.js and similar tools usually work this way.

Classic analytics scripts count a view when a page loads. In an SPA that happens once, so a visitor who looks at six screens might be counted as seeing one. People then add code to fix it, the tool turns out to have a fix of its own, and every screen is counted twice.

**The rule that avoids both is: let exactly one thing report page views.** Either the analytics tool watches the address bar, or your code reports each change. Choose one, and make sure the other is off.

## Find out what you have now

Before changing anything, do this two-minute check.

1. Open your site in Chrome, open the developer tools and choose the **Network** tab.
2. Type `collect` in the filter box. That's part of the address Google Analytics sends its data to. For other tools, filter by the tool's name.
3. Load a page, then click through three more screens inside your app.
4. Count the page view requests. In GA4 they contain `en=page_view`.

| Page views sent for 4 screens | What's going on |
|---|---|
| 4 | It works, so leave it alone |
| 1 | Only the first load is counted |
| 7 or 8 | Two things are reporting the same view |
| 5 | One extra, often from a redirect or an address that changes twice |

GA4 sometimes groups events together in one request, so look inside the payload as well. **DebugView**, in GA4's Admin section, shows them one by one and is easier to read.

## Option A: let GA4 watch the address (easiest)

GA4 can do this by itself. Its [enhanced measurement](https://support.google.com/analytics/answer/9216061) listens for changes in the browser's history, which is what happens when a modern router changes the address.

1. Go to **Admin**, then **Data streams**, and choose your website.
2. Under **Enhanced measurement**, click the gear.
3. Open **Show advanced settings** below Page views.
4. Check that **Page changes based on browser history events** is on.

That's everything. For most apps we'd stop here, because there's no code to look after.

It has three weak spots:

- **It can fire too early.** The address may change before your new page title is set, so a view gets the title of the previous screen.
- **It counts small changes too.** If your app updates the address when someone filters a table, each filter might become a page view.
- **It misses addresses after a `#`.** By default, GA4's page address [leaves that part out](https://developers.google.com/analytics/devguides/collection/ga4/views), so `/#/settings` and `/#/billing` look the same.

If one of those bothers you, use option B.

## Option B: report views from your router

First, switch off both automatic methods. This is where nearly all double counting comes from, because there are **two** switches.

**Switch 1,** in your Google tag. It stops the view on first load:

```js
gtag("config", "G-XXXXXXX", { send_page_view: false });
```

**Switch 2,** in GA4's settings: turn off "Page changes based on browser history events", in the place described above. Google's documentation points out that switch 1 [doesn't stop the history events](https://developers.google.com/analytics/devguides/collection/ga4/views), so you need them both.

Then send the view yourself:

```js
gtag("event", "page_view", {
  page_title: document.title,
  page_location: window.location.href
});
```

### Next.js with the App Router

Next.js has a [ready-made Google Analytics component](https://nextjs.org/docs/app/guides/third-party-libraries), which relies on enhanced measurement. Use that with option A, and you don't need any of this. For your own version, a small client component works:

```jsx
"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PageViews() {
  const pathname = usePathname();
  const last = useRef(null);

  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    window.gtag?.("event", "page_view", {
      page_title: document.title,
      page_location: window.location.href
    });
  }, [pathname]);

  return null;
}
```

Put `<PageViews />` in your root layout, once. We compare the path only, on purpose. A change from `?tab=1` to `?tab=2` won't count as a new page, which is what most people want.

### React Router

The idea is the same, with [`useLocation`](https://reactrouter.com/api/hooks/useLocation):

```jsx
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

export function PageViews() {
  const { pathname } = useLocation();
  const last = useRef(null);

  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    window.gtag?.("event", "page_view", {
      page_title: document.title,
      page_location: window.location.href
    });
  }, [pathname]);

  return null;
}
```

The `last` value has a job. In development, React's Strict Mode [runs effects an extra time](https://react.dev/reference/react/StrictMode) to help you find bugs, and without that check you'd see two views and go looking for a problem that isn't there.

### If your app uses `#` addresses

Send the part after the `#` as if it were a normal path, so each screen gets its own row:

```js
page_location: window.location.origin + window.location.hash.replace("#", "")
```

## Option C: Google Tag Manager

If everything runs through Tag Manager, Google has [a guide for this setup](https://developers.google.com/analytics/devguides/collection/ga4/measure-spa-gtm). In short:

1. Turn off "Page changes based on browser history events" in GA4.
2. Create a trigger of the type **History Change**.
3. Create a **Google Analytics: GA4 Event** tag with the event name `page_view`, and connect it to that trigger.
4. Use Preview mode and click through your app to check.

Be careful if your developers also send views from the code. Tag Manager and code together are a classic source of doubles.

## Duplicate events that aren't page views

The same bug hits your other events, and there it costs more, since a sign-up counted twice makes a channel look twice as good.

- **Listeners that pile up.** If a component adds a click listener each time it appears and never removes it, the third visit to that screen sends three events. Clean up in the effect's return function.
- **Events tied to a screen.** If "sign-up complete" fires whenever the thank-you screen shows, then going back and forward sends it again. Send it when the server says the account was created.
- **Purchases without an ID.** Give each payment a `transaction_id`, and GA4 will [drop the repeats](https://support.google.com/analytics/answer/12313109).

## The source problem nobody warns you about

There's a second bug in single-page apps, and it's harder to spot.

In an SPA, the referrer never changes. The browser sets it when the app first loads, and it's still there twenty screens later. Most tools handle that well. But suppose a visitor lands on `/?utm_source=linkedin` and your router quickly moves them to `/welcome`, without the tag. If your analytics loads after that, the tag is gone, and the visit looks direct.

To prevent it, load analytics before your router redirects, or keep the query string when you do. You can test it by opening a tagged link in a private window and checking the source in DebugView. There's more on lost sources in our guide to [direct traffic](#direct-traffic).

## How other tools deal with this

Most modern website analytics tools watch the browser's history for you, with no setup. If you don't need GA4 for other reasons, switching can be less work than fixing it. We compared several in our list of [analytics tools for Next.js](#best-analytics-tools-for-nextjs).

PulseARR, our own tool for SaaS teams on Stripe, does it too. It counts a view when the path changes and ignores changes to the query or the part after `#`. So filters don't create false views. The flip side is that an app which keeps its screens behind a `#` will show up as a single page, and you'd want another tool for that.

## Your checklist

- Only one thing sends page views
- Four screens give four page views
- Each view has the right title
- Filters and tabs don't create views, unless you want them to
- Back and forward buttons count once each
- A tagged link keeps its source through the first redirect
- Sign-ups and purchases are sent once

## FAQs

### Does GA4 support single-page apps?

Yes. With enhanced measurement on, it records a view whenever the address changes through the browser's history. You may still need code for titles or `#` addresses.

### Why are my GA4 page views doubled?

Usually because your code and enhanced measurement are both sending them. Turn off one. Also look for the same tag placed in Tag Manager and in your code.

### Should every screen be a page view?

Count it if a user would call it a page. For pop-ups, tabs and steps in a form, an event with a clear name is easier to read later.

### Is Next.js a single-page app?

Partly. The first page comes from the server and later clicks happen in the browser, so for analytics you can treat it as one.

## Test it again after each release

Router upgrades and new layouts are when this breaks, so keep the four-screen test on your release list. It takes two minutes. Once your page views are right, the more interesting question is which of those visitors pay. The [live demo of PulseARR](https://app.pulsearr.com/demo) has visitor paths you can click through, page by page, up to the day someone subscribed.
