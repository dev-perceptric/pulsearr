---
title: 7 Best Analytics Tools for React Apps in 2027
description: Compare 7 analytics tools for React apps built with Vite and React Router, with copyable setup code, real prices and fixes for missing page views.
publish: 2027-02-20T16:38:00-05:00
---

You added an analytics script to your React app, clicked through six pages, and the dashboard says you viewed one. Nothing is broken. React Router swapped the content without loading a new page, and your script never noticed.

The tools below all have an answer to that, and with most of them it's automatic. For a SaaS that bills through Stripe, we'd start with **PulseARR**. For what people do inside the app, go with **PostHog**. For a simple count of pages, **Plausible**, **Umami** and **Fathom** are all pleasant.

PulseARR is our product, so keep that in mind when you see it at the top. This guide is for React without Next.js, mostly Vite and React Router. If you're on Next.js, its server code changes a few things, and we have a [separate list for that](#best-analytics-tools-for-nextjs). Prices and features were checked on January 1, 2027.

## Three React problems to solve first

### Page changes that don't load a page

A React app is a single-page app. The browser loads one HTML file, and React Router changes the address with a browser feature called the History API. A good analytics script listens for that. Our guide to [analytics in single-page apps](#single-page-application-analytics) goes deeper, and the table below tells you which tools need a setting.

### Addresses full of IDs

`/projects/8f31c2aa/edit` and `/projects/b72aa914/edit` are the same screen with different data. Left alone, they'll fill your top pages report with hundreds of rows that each have one view. If your tool lets you send the address yourself, tidy it first:

```js
// src/cleanPath.js
// Turns /projects/8f31c2aa/edit into /projects/:id/edit
export function cleanPath(path) {
  return path
    .split("/")
    .map((part) =>
      /^\d+$/.test(part) || /^(?=.*\d)[0-9a-f-]{8,}$/i.test(part) ? ":id" : part
    )
    .join("/");
}
```

It replaces whole numbers, and codes of 8 or more characters made of 0 to 9 and a to f with at least one digit. If your IDs look different, change the second pattern.

### Strict Mode counts twice

In development, React's Strict Mode runs each effect twice on purpose, to help you find mistakes. So a page view sent from `useEffect` shows up twice while you're coding. It won't in production. Check your numbers on the built app before you go hunting for a bug.

## 7 best analytics tools for React compared

| Tool | Best for | Page changes | Free option | Paid from |
|---|---|---|---|---|
| PulseARR | SaaS apps on Stripe | Automatic | 2,500 events in total | $9 a month |
| PostHog | Product analytics and flags | With its current defaults | 1 million events a month | Pay per use |
| OpenPanel | Product reports at a low price | One setting | Self-host | $2.50 a month |
| Plausible | A public website | Automatic | 30-day trial | $9 a month |
| Umami | Hosting it yourself | Automatic | 100,000 events a month | $20 a month |
| Fathom | Many small projects | One attribute | 7-day trial | $15 a month |
| Google Analytics | Google Ads | One box to tick | Everything | Free |

### 1. PulseARR

**Best for:** React apps that sell subscriptions through Stripe
**Pricing:** Free for 2,500 events, then from $9 a month
**Website:** [pulsearr.com](https://pulsearr.com/)

![PulseARR's live feed of visits and payments](images/pulsearr-feed.webp)

We make PulseARR to answer one question: which visits turned into monthly revenue? In a React project, two lines go in the `<head>` of `index.html`, and route changes are counted from then on. There's no package to keep up to date.

```html
<script>window.pulsearr=window.pulsearr||function(){(pulsearr.q=pulsearr.q||[]).push(arguments)}</script>
<script defer data-site="YOUR_KEY" src="https://app.pulsearr.com/js/pulse.js"></script>
```

Then tell it who signed in, so a payment can be matched to the first visit:

```jsx
useEffect(() => {
  if (!user) return;
  window.pulsearr("identify", { user_id: user.id, email: user.email, name: user.name });
}, [user]);
```

Here are PulseARR's main features:

- New monthly revenue beside each source, page and campaign (every plan)
- Goals from one line of code, or from an attribute on a button (every plan)
- Churn and lifetime value by channel (every plan)
- A script of about 3 KB that skips localhost (every plan)

A few limits to plan around:

- Query strings aren't kept, apart from campaign tags. If your screens differ only by `?tab=billing`, they'll count as one page.
- There are no funnels, recordings or feature flags.
- Stripe is the only payment system it reads.
- It's in private beta, which makes it free for now, though you may wait a little for a spot.

Overall, it's the right fit for a React SaaS with a marketing question. For a question about the interface, take the next one.

#### PulseARR pricing

- **Free:** 2,500 events in total
- **Analytics:** $9 a month for 10,000 events, $19 for 100,000

See [PulseARR's pricing](https://pulsearr.com/pricing/).

### 2. PostHog

**Best for:** Knowing what people do in your app, and controlling what they see
**Pricing:** Free for 1 million events a month, then pay per use
**Website:** [posthog.com](https://posthog.com/)

![PostHog's product analytics page](images/posthog-product-analytics.webp)

Of everything here, PostHog feels most at home in React. It has a provider, hooks, and a [guide for each mode of React Router](https://posthog.com/docs/libraries/react-router). Install `posthog-js` and `@posthog/react`, then wrap your app:

```jsx
// src/main.jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import posthog from "posthog-js";
import { PostHogProvider } from "@posthog/react";
import App from "./App";

posthog.init(import.meta.env.VITE_POSTHOG_PROJECT_TOKEN, {
  api_host: import.meta.env.VITE_POSTHOG_HOST,
  defaults: "2026-08-30",
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PostHogProvider client={posthog}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </PostHogProvider>
  </StrictMode>
);
```

The `defaults` line matters. It picks a dated set of settings, and the recent ones count route changes for you.

Here are PostHog's main features, each with a free monthly amount:

- Funnels, retention and paths
- Feature flags you can read with a hook
- Session recordings
- Error tracking, with an error boundary for React

A few limits to plan around:

- It's the heaviest tool on this list, both to load and to learn.
- Recordings and flags each have their own price once you pass the free amounts.

Overall, choose it if your question starts with "why don't people finish…"

#### PostHog pricing

You get 1 million events, 5,000 recordings and 1 million flag requests each month for nothing. See [PostHog's pricing](https://posthog.com/pricing).

### 3. OpenPanel

**Best for:** Funnels and user pages without a big tool
**Pricing:** From $2.50 a month, or free if you host it
**Website:** [openpanel.dev](https://openpanel.dev/)

![OpenPanel's dashboard, as shown in its GitHub README](images/openpanel.webp)

OpenPanel has a small web package that it [recommends for React apps](https://openpanel.dev/docs/sdks/react). You create one object in its own file and import it wherever you need it:

```js
// src/openpanel.js
import { OpenPanel } from "@openpanel/web";

export const op = new OpenPanel({
  clientId: "YOUR_CLIENT_ID",
  trackScreenViews: true,
  trackOutgoingLinks: true,
  trackAttributes: true,
});
```

Route changes are off until `trackScreenViews` is true. With `trackAttributes` on, a button such as `<button data-track="exported_report">` reports its own clicks, which keeps tracking code out of your handlers.

Here are OpenPanel's main features, all on every plan:

- Funnels, retention and user profiles
- Traffic reports without cookies
- Session recordings
- Unlimited websites and teammates

A few limits to plan around:

- New events wait when you've used up your plan for the month.
- There's no feature flag product.

Overall, it's a good size for a product with one or two developers.

#### OpenPanel pricing

- **5,000 events:** $2.50 a month
- **100,000 events:** $20 a month
- **1 million events:** $90 a month

See [OpenPanel's pricing](https://openpanel.dev/pricing).

### 4. Plausible

**Best for:** The public pages of your app
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Paste Plausible's script in `index.html` and you're finished. It [counts a page view](https://plausible.io/docs/spa-support) each time React Router pushes a new address. It ignores the ones your app replaces, so a redirect from `/` to `/home` won't count twice.

Here are Plausible's main features:

- Visitors, sources and pages on one screen (Starter)
- Goals and custom events (Starter)
- Extra details on events (Business)
- Funnels (Business)

A few limits to plan around:

- A change to the query string alone isn't a new page view.
- It can't follow one person across days, so it won't tell you about retention.

Overall, it's the calm choice for a landing page, a blog or docs.

#### Plausible pricing

- **Starter:** $9 a month for one site
- **Growth:** $14 a month for 3 sites
- **Business:** $19 a month for 10 sites

Each covers 10,000 pageviews a month. See [Plausible's pricing](https://plausible.io/#pricing).

### 5. Umami

**Best for:** Developers who'd like to run their own
**Pricing:** Free for 100,000 events a month, then from $20
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

Umami is one script tag, and it follows route changes without being asked. It gives you `umami.track("exported_report")` for custom events, or you can put the event name in the HTML.

If you'd like full control over what's sent, set `data-auto-track="false"` on the script and call `umami.track()` yourself. That's where the `cleanPath` function from earlier fits nicely:

```jsx
import { useEffect } from "react";
import { useLocation } from "react-router";
import { cleanPath } from "./cleanPath";

export function PageViews() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.umami?.track((props) => ({ ...props, url: cleanPath(pathname) }));
  }, [pathname]);
  return null;
}
```

Put `<PageViews />` once, inside your router. Load Umami's script without `defer` if you find that the very first page is missed, because React may run before the script is ready.

Here are Umami's main features:

- Funnels, goals, journeys and retention (Hobby)
- Revenue from events you send (Hobby)
- 20 websites (Pro)
- Session recordings (Business)

A few limits to plan around:

- The free plan is for one website, with six months of data.
- Recordings are on the $200 plan.

Overall, it's small, open source and easy to like.

#### Umami pricing

- **Hobby:** free
- **Pro:** $20 a month for 1 million events
- **Business:** $200 a month for 10 million

See [Umami's pricing](https://umami.is/pricing).

### 6. Fathom

**Best for:** People who launch something new every season
**Pricing:** From $15 a month, with a 7-day free trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's public demo dashboard](images/fathom.webp)

One Fathom account covers 50 websites, so your fifth side project costs nothing extra. For React, you add one attribute to the script:

```html
<script src="https://cdn.usefathom.com/script.js" data-site="ABCDEFG" data-spa="auto" defer></script>
```

`data-spa="auto"` turns on [its single-page mode](https://usefathom.com/docs/script/script-advanced), and it also understands older apps that keep the route after a `#`. Few tools bother with those.

Here are Fathom's main features, all on every plan:

- One dashboard for each site, without analytics cookies
- Events, with a sale value if you like
- A Google Search Console connection
- Unlimited teammates

A few limits to plan around:

- There are no funnels, and you can't look at a single user.
- The trial asks for a card.

Overall, it's simple and steady, and the price makes sense from the second project on.

#### Fathom pricing

- **100,000 pageviews:** $15 a month
- **200,000 pageviews:** $25 a month
- **500,000 pageviews:** $45 a month

See [Fathom's pricing](https://usefathom.com/pricing).

### 7. Google Analytics

**Best for:** Apps that advertise on Google
**Pricing:** Free
**Website:** [analytics.google.com](https://marketingplatform.google.com/about/analytics/)

![Google Analytics, as shown on its homepage](images/google-analytics.webp)

Google's tag goes in `index.html` too. Then open your data stream's settings, find enhanced measurement, and make sure page changes [based on browser history events](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications) is ticked. That covers React Router.

A common slip is to have that box ticked and also send page views from a `useEffect`. You'd count everything twice, in production this time. Choose one way.

Here are Google Analytics' main features, all free:

- Traffic, campaign and landing page reports
- A link to Google Ads
- Funnels you build in Explore
- Export of raw data to BigQuery

A few limits to plan around:

- It's a lot of tool for a small app.
- In many countries, you'll need consent before it sets cookies.

Overall, add it when you start buying ads, and use something friendlier until then.

#### Google Analytics pricing

Most apps will never pay. A paid version exists for very large ones.

## Check your setup in five minutes

Do this on the built app, because several tools skip localhost:

1. Open your site in a private window with ad blockers off.
2. Open the browser's network panel, and filter by your tool's name.
3. Click to three different routes. You should see one request for each.
4. Press the back button. That should count as well.
5. Reload a deep link such as `/settings`. It should count once.

If step 3 shows two requests for each click, you're tracking automatically and by hand. If it shows none, you're missing a setting from the table above.

Does your site send a Content Security Policy, the header that lists which addresses a page may load from? Then the script may be blocked without any message except one in the console. Add your tool's address to `script-src` and `connect-src`.

## Which one should you add?

- **Your app takes Stripe payments:** PulseARR for where customers come from, and PostHog's free plan for what they do next.
- **You want product charts for the price of a coffee:** OpenPanel.
- **It's a public site with a bit of React:** Plausible, or Umami if you'd rather host it.
- **You have a folder of small projects:** Fathom.
- **You pay for Google Ads:** Google Analytics, plus one of the others.

## FAQs

### How do I add analytics to a React app?

Paste the tool's script in the `<head>` of `index.html`, which every Vite project has at its root. Tools with a React package, such as PostHog, go in `main.jsx` instead. Then click between routes and check that each one counts.

### Does Google Analytics work with React Router?

Yes, if enhanced measurement is on and set to count browser history changes. You don't need a separate package for it.

### Should I use react-ga?

We'd skip it for new projects. Google's tag handles route changes by itself now, so an extra package gives you one more thing to update.

### Why are my page views counted twice?

In development, it's nearly always Strict Mode. In production, it usually means automatic tracking and your own code are both sending page views.

### Where do I track button clicks?

In the click handler, after the thing worked. If you send "report exported" before the export finishes, you'll count the failures as well.

Pick one tool, add it to `index.html`, and do the five-minute check tonight. If you chose ours and want to see where you'll end up, [the demo has a live feed](https://app.pulsearr.com/demo) you can watch.
