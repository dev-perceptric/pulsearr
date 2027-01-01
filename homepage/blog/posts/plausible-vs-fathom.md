---
title: Plausible vs Fathom (2027)
description: Plausible and Fathom look alike, so price, websites and a few reports decide it. Compare costs at five traffic levels and pick with one simple rule.
publish: 2027-01-26T07:29:00-05:00
---

Put Plausible and Fathom next to each other and it's hard to tell which is which. Both fit your traffic on one page. Both work without cookies, both came along as a friendlier answer to Google Analytics, and both are paid for by customers instead of ads.

So the choice comes down to your bill and a handful of features. Here's the rule we'd use: **below 10,000 pageviews on one site, Plausible is cheaper. Above that, Fathom is cheaper, unless you need funnels, user journeys or EU-only hosting, which point back to Plausible.**

We make PulseARR, which competes with both for some customers. It isn't a great match for most people comparing these two, so you'll only see it in a short note further down. Prices and features were checked on January 1, 2027, on each company's website and docs.

## Plausible vs Fathom in one table

| | Plausible | Fathom |
|---|---|---|
| Lowest price | $9 for 10,000 pageviews | $15 for 100,000 pageviews |
| How plans work | Three plans, each with its own features | One plan, every feature |
| Websites | 1, 3 or 10, more for a fee | 50 or more |
| Team members | 1, 3 or 10 | Unlimited |
| Trial | 30 days, no card | 7 days, card needed |
| Cookies | None | None |
| Funnels and journeys | Business plan | Not on its feature list |
| Revenue | Business plan | Every plan |
| Search Console | Yes | Yes |
| AI help | MCP connection for your own AI app | Luna, an assistant inside the dashboard |
| Open source | Yes, and you can self-host | Hosted only |
| Where data goes | EU | EU visitors in the EU, everyone else in the US |
| History | Kept while you subscribe | Kept while you subscribe |

## What you'd pay at each traffic level

Fathom has a single price for each size, so we've lined it up with all three of Plausible's plans:

| Monthly pageviews | Fathom | Plausible Starter | Plausible Growth | Plausible Business |
|---|---|---|---|---|
| 10,000 | $15 | $9 | $14 | $19 |
| 100,000 | $15 | $19 | $29 | $39 |
| 200,000 | $25 | $29 | $44 | $59 |
| 500,000 | $45 | $49 | $74 | $99 |
| 1 million | $60 | $69 | $104 | $139 |

Two things stand out. Fathom is the cheaper one in every row from 100,000 up, even against Plausible's smallest plan. And the gap is widest when you need more than one person or site, because Fathom includes those and Plausible charges for a bigger plan.

Watch the space between the first two rows as well. Plausible goes straight from 10,000 to 100,000. So a site with 14,000 pageviews pays $19 on Starter, or $15 at Fathom.

Both save you two months if you pay yearly. The live prices are on [Plausible's site](https://plausible.io/#pricing) and [Fathom's pricing page](https://usefathom.com/pricing).

## Where they really differ

### Seeing the steps people take

Plausible's Business plan has [funnels](https://plausible.io/docs/funnel-analysis), which show how many people finish each step of something like a sign-up. It has user journeys too, which map the routes people take between pages. Fathom doesn't list either one. You can track events in Fathom and filter by page, and that tells you the result without the steps in between.

If you're trying to fix a leaky checkout, this matters more than a few dollars a month.

### What happens when someone comes back after lunch

Here's a small difference in how they count that can change your source report. Plausible treats it as a new visit if a person has been away for more than 30 minutes. Fathom [uses a 24-hour window](https://usefathom.com/docs/start/measurement), so the morning and the afternoon belong together.

Say someone finds you through a newsletter at 10 a.m., then returns at 3 p.m. by typing your address, and signs up. Plausible would credit the sign-up to a direct visit. Fathom keeps the first source for the day, so the newsletter gets it. Both start over the next day, so a person who sleeps on it is a stranger to either tool.

### Where your data lives

Plausible keeps everything in the EU, on European-owned servers. Fathom is a Canadian company. It sends visitors from the EU through EU servers automatically, and processes others in the US. There's an option to send everyone through the EU if you need it. If your legal team wants "EU, full stop", Plausible is the shorter conversation.

### Running it yourself

Plausible's code is open, and there's a free version you can host. Fathom is a hosted service only.

## How they handle sales

![Fathom's public demo dashboard](images/fathom.webp)

In both, you send the amount when a purchase happens, and you can sort your sources by it. Fathom includes that on its $15 plan. Plausible asks for Business, which is $19 to $39 at the smaller sizes.

There's one small trap if you set up both during a trial. Fathom wants the value in cents, and Plausible wants the normal amount. A $49 sale looks like this:

```js
// Fathom: cents
fathom.trackEvent('purchase', { _value: 4900 });

// Plausible: dollars and a currency
plausible('Purchase', { revenue: { currency: 'USD', amount: 49.00 } });
```

Mix them up and your revenue will be a hundred times too high or too low, which at least makes the mistake easy to notice.

Neither of them reads your payment tool, so they won't show renewals, refunds from Stripe, MRR or churn. If you sell subscriptions through Stripe and that's the part you care about, our product PulseARR is made for it. We've compared it with each one: [PulseARR vs Plausible](#pulsearr-vs-plausible) and [PulseARR vs Fathom](#pulsearr-vs-fathom).

## Three people, three answers

**Maya writes a blog with 6,000 pageviews a month.** She doesn't sell anything. Plausible's Starter plan at $9 is all she needs.

**Jon builds websites for 30 local businesses.** Together they get 90,000 pageviews. Fathom covers all of them for $15. On Plausible he'd need Business plus the extra sites add-on, for $89. Fathom is the easy choice.

**Sofia runs marketing for a software company.** She has one site with 150,000 pageviews and wants to know where people leave the sign-up form. She'd pay $59 on Plausible and $25 on Fathom, but only Plausible has the report she's after. It's worth the difference.

Your situation is probably close to one of these. (They're all made up, in case you were wondering.)

## What they both do well

It would be easy to over-think this. Either one gives you a fast, readable report and a clear conscience about tracking. Both can import your Google Analytics history, show AI traffic from places like ChatGPT, email reports to you or a client, and share a dashboard with a link. Neither company will lock you out after a single busy day.

If you pick the "wrong" one, you've still picked a good one.

## FAQs

### Is Fathom cheaper than Plausible?

From about 10,000 pageviews up, yes. At 100,000 pageviews it's $15 against $19 to $39. For a small single site under 10,000, Plausible's $9 plan is cheaper.

### Which one is easier to use?

They're about even. Fathom shows a little more on one screen, and Plausible has a few more reports to open below the main page. Both have public demos, so you can settle it in five minutes.

### Do I need a cookie banner with either of them?

Both companies say you don't need one for their analytics. Other scripts on your site may still require it, and rules vary, so ask a lawyer if you're unsure.

### Can I move from Fathom to Plausible or back?

Both let you export your data. Check the import options before you commit, since each one is mainly built to bring in Google Analytics history.

### Which one has a longer trial?

Plausible, with 30 days and no card. Fathom gives you 7 days and asks for a card, with an email before it charges you.

## Settle it with a free hour

Start with the demos. Open [Plausible's live stats](https://plausible.io/plausible.io) and [Fathom's demo](https://app.usefathom.com/demo), and look up the same thing in each, such as the top page from Google last week.

If one feels better, go with it. If you can't tell them apart, count your websites and your pageviews, and let the price table decide. For more detail before you pay, we've written up [Plausible's pricing](#plausible-pricing) and [Fathom's pricing](#fathom-analytics-pricing) separately.
