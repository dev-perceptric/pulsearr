---
title: First-Party vs Third-Party Cookies in Analytics
description: First-party cookies belong to the site you're on. Third-party ones follow you between sites. See how long each lasts and what it means for your analytics.
publish: 2027-02-11T14:27:00-05:00
---

Open any website and look at the address bar. A cookie that belongs to *that* address is a first-party cookie. A cookie that belongs to some other company, whose code happens to be on the page, is a third-party cookie.

That's the whole difference, and it decides a lot. Most website analytics tools use first-party cookies, so the slow end of third-party ones has hurt them far less than you may have heard. What does affect them is how long a first-party cookie is allowed to live, and that's getting shorter in some browsers.

## The difference with an everyday example

Think of a coat check. A theater gives you a ticket with a number, and the next time you hand it over, they know which coat is yours. That's a first-party cookie. The number means something only inside that theater.

Now imagine one company runs the coat check in a hundred theaters and uses the same ticket number for you in all of them. It could write down every show you've seen. That's a third-party cookie.

| | First-party | Third-party |
|---|---|---|
| Belongs to | The site in the address bar | Another company |
| Can be read on | That site only | Every site that loads the company's code |
| Typical jobs | Staying signed in, carts, analytics | Ads that follow you, tracking between sites |
| Safari | Allowed, with time limits for some | Blocked |
| Firefox | Allowed | Kept in a separate jar for each site |
| Chrome | Allowed | Allowed unless you turn them off, blocked in Incognito |

One thing confuses nearly everyone: **a script from another company can set a first-party cookie.** When you add Google Analytics, the code comes from Google, but the cookie it creates belongs to *your* domain. It can't be read on other people's websites.

## What happened to third-party cookies

For years, the headlines said they were about to disappear. Here's where things stand.

**Safari** [blocks all of them](https://webkit.org/tracking-prevention/) and has for years.

**Firefox** gives each website [its own cookie jar](https://blog.mozilla.org/en/products/firefox/firefox-rolls-out-total-cookie-protection-by-default-to-all-users-worldwide/), so a company can't recognize you from one site to the next. That's been on by default since 2022.

**Chrome** planned to remove them and changed its mind. In April 2025, Google said it would [leave the choice to users](https://privacysandbox.com/news/privacy-sandbox-next-steps/) in Chrome's settings. Six months later it [retired most of the technologies](https://privacysandbox.google.com/blog/update-on-plans-for-privacy-sandbox-technologies) meant to replace them.

So third-party cookies still exist, for some people, in some browsers. If a tool needs them to work, it's missing everyone on an iPhone. That's a good reason to avoid depending on them, whatever Chrome does next.

## Which analytics tools use which

| Kind of tool | Usually uses |
|---|---|
| Google Analytics 4 | First-party cookies, called [`_ga` and `_ga_` plus an ID](https://support.google.com/analytics/answer/11397207) |
| Product analytics, such as PostHog or Mixpanel | First-party cookies or browser storage |
| Revenue attribution for SaaS, such as PulseARR or DataFast | First-party cookies |
| Plausible, Fathom, Simple Analytics | No cookies |
| Advertising pixels, such as Meta's | Both kinds, in many cases |

You can check any site yourself. In Chrome, open the developer tools, choose **Application**, then **Cookies**. The list shows each cookie's domain. If it matches the address bar, it's first-party.

## The limit that really matters: how long they last

A first-party cookie can be set to last a year or two. The browser may have other ideas.

- **Safari** deletes cookies and storage created by scripts after [seven days without a visit](https://webkit.org/tracking-prevention/). If the visitor came through a link with tracking details from a known tracker, it can be 24 hours.
- **Chrome** caps every cookie at [400 days](https://support.google.com/analytics/answer/11397207).
- **People** clear them, use private windows or buy new phones.

Here's what seven days means in practice. Take three made-up visitors who all find you through a podcast on March 1, then come back to buy on March 20.

| | Visits | What the tool sees on March 20 |
|---|---|---|
| Visitor A, Safari | March 1 and 20 | A new visitor, direct. The podcast gets no credit |
| Visitor B, Safari | March 1, 6, 12, 18 and 20 | The same person, from the podcast |
| Visitor C, Chrome | March 1 and 20 | The same person, from the podcast |

A and C did exactly the same thing, and only the browser was different. Visitor B keeps the cookie alive, because each visit is within seven days of the last. So the loss falls mostly on slow buyers who use Apple devices.

If your customers usually decide within a week, this barely touches you. If they take two months, expect Direct to be larger than it should be.

## What each kind means for matching a customer

Say you want to know which channel brought a paying customer. You need one thread that runs from the first visit to the payment.

**With a first-party cookie,** the thread holds while the person stays in the same browser and the cookie survives. At checkout, your site can read the cookie and pass its code to your payment tool. We show how in our guide to [revenue attribution in Stripe](#stripe-revenue-attribution).

**With a third-party cookie,** the thread could run across different websites too. Advertisers used it to answer "did people who saw our ad on a news site buy later?" That's the part that no longer works for a large share of people. Ad platforms now lean on other methods, such as click IDs in links and estimates.

**With no cookie,** there's usually no thread after a day or so. You'll know how many people came from the podcast, and not whether one of them paid three weeks later. We cover that trade-off in [what cookieless tracking loses](#cookieless-tracking).

**With a sign-in,** you don't depend on the cookie anymore. Once someone has an account, you know them by their user ID, on any device.

So the strongest setup is a first-party cookie to remember the first visit, and a sign-in to take over as soon as possible.

## Can you make first-party cookies last longer?

Yes, somewhat, and it's fair to ask whether you should.

Safari's seven-day limit is for cookies set by scripts in the page. Cookies set by your own web server, when it answers a request, are treated differently. So some teams have their server set the cookie. But Apple also looks for tricks: when a subdomain only hides another company's server, the [seven-day cap applies again](https://webkit.org/tracking-prevention/).

A plainer way works just as well for most SaaS teams. When someone signs up, save the source of their first visit in your own database, next to their account. From then on it doesn't matter what happens to the cookie. Our guide to [tracking the sign-up source](#track-signup-source) has the code.

## How PulseARR uses cookies

We make PulseARR, so here's exactly what it does. It sets first-party cookies on your own domain. One holds a random visitor ID and is set for a year, and another remembers the current visit for 30 minutes. They're shared between your website and your app if both are on the same main domain. We don't set third-party cookies.

Because a script sets them, Safari's seven-day limit applies to ours as it does to others. If that cuts the thread, and the customer never signed in before, their revenue shows up under a later source or under Unknown.

These cookies also recognize a person over time, so in many countries you'd ask before setting them. PulseARR can wait for a yes from your banner. If you'd rather have no cookies, one of the [cookieless analytics tools](#best-cookieless-analytics-tools) is a better match.

## Do first-party cookies need consent?

Often, yes. It's a common belief that only third-party cookies do. European rules ask whether the cookie is [strictly necessary](https://eur-lex.europa.eu/eli/dir/2002/58/2009-12-19/eng) for what the visitor asked for, and who owns it doesn't settle the question. A cookie that keeps you signed in is necessary. One that counts visits usually isn't, though some countries have exceptions.

This is general information, so please check your own case with a lawyer.

## FAQs

### Is Google Analytics a third-party cookie?

No. GA4's main cookies are first-party, set on your own domain. The script comes from Google and the data goes to Google, which is why people mix it up.

### Will analytics stop working if Chrome blocks third-party cookies?

Tools based on first-party cookies would carry on. Ad retargeting and some ad reports would be hit much harder.

### Are first-party cookies safer for privacy?

They reveal less, since they can't follow someone across websites. They can still be used to build a detailed picture of a person on a single site, so it depends on what's collected.

### What replaces third-party cookies?

There isn't one replacement. Companies use a mix of sign-ins, click IDs in links, data sent from servers and statistical estimates.

## Look at your own cookie jar

Open your website in Safari and in Chrome, look at the cookies and write down who owns each. It takes five minutes, and you may find a leftover from a tool you stopped paying for. Removing that is an easy win. And if you want to see what a first-party cookie makes possible, [PulseARR's demo](https://app.pulsearr.com/demo) shows customers with the page and source that first brought them.
