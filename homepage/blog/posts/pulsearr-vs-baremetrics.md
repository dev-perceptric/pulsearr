---
title: PulseARR vs Baremetrics: With or Without the Source (2027)
description: PulseARR vs Baremetrics: compare metrics, marketing sources, failed payment recovery and price, with a worked example and when to use both.
publish: 2027-01-22T19:13:00-05:00
---

**Choose Baremetrics if you want to win back failed payments and canceling customers. Choose PulseARR if you want to know which marketing brought your customers in, and which of it brought people who stayed.** Both show MRR, churn and retention. They part ways on what comes before and after those numbers.

We make PulseARR, so you're reading one side's view. We've tried to be fair about it, and there's a whole section below on what Baremetrics does that we don't. Everything was checked on January 1, 2027.

## PulseARR vs Baremetrics at a glance

| | PulseARR | Baremetrics |
|---|---|---|
| Starts from | The first visit to your website | The first payment or trial |
| MRR, ARR, churn, LTV, NRR | Yes, 17 metrics | Yes, and more of them |
| New MRR by marketing channel | Yes | Only if you send the source in yourself |
| Website visitors, pages and campaigns | Yes | No |
| Failed payment recovery | No | Yes, $129 a month extra |
| Cancellation surveys and offers | No, it shows Stripe's reason | Yes, $129 a month extra |
| Forecasting | No | Yes, on Scale or as an extra |
| Payment tools | Stripe | Stripe, Chargebee, Recurly, Braintree, app stores and more |
| Free level | 2,500 events in total | Core metrics up to $180K ARR |
| Paid from | $9 a month, by traffic | $49 a month, by revenue |

MRR is monthly recurring revenue, the amount your active subscriptions bring in each month.

## What is PulseARR?

![PulseARR's Channels page, with visitors and new MRR for each source](images/pulsearr-channels.webp)

PulseARR is website analytics for SaaS companies. You add a small script to your site and give it read-only access to Stripe. When someone pays, it connects that customer to their first visit, so you can see which source, page and campaign they came from.

After that it keeps watching. If the customer upgrades, downgrades or leaves, the change goes to the channel that brought them. So "Google sent 14 customers" can become "Google sent 14 customers and 13 are still here."

## What is Baremetrics?

![Baremetrics' homepage](images/baremetrics.webp)

Baremetrics is a subscription dashboard that plugs into your billing tool. It covers MRR, churn, lifetime value, trials, segments and benchmarks against other companies.

Its best-known parts are the two you add on. Recover contacts customers whose cards fail. Cancellation Insights asks leavers why, and follows up.

## The same month in both tools

Let's use a made-up company called Tidewell. In June it starts at $20,000 in MRR, gains $2,400, and loses $1,500.

**Baremetrics** would show MRR of $20,900, then break down the $1,500. Perhaps $600 was failed cards and $900 was people who canceled. It can email the failed-card customers the same day. If it gets 35% of that $600 back, which is the [median rate it publishes](https://baremetrics.com/recover), Tidewell keeps $210.

**PulseARR** would show the same $20,900, then split it by source:

| First source | New MRR | Churned MRR | Net |
|---|---|---|---|
| Google | $900 | $200 | +$700 |
| ChatGPT | $700 | $50 | +$650 |
| Facebook ads | $600 | $1,100 | -$500 |
| Direct | $200 | $150 | +$50 |
| **Total** | **$2,400** | **$1,500** | **+$900** |

Now June has a story. Facebook ads look fine by new customers and bad by who stays. Tidewell might pause those ads, or change who they're aimed at.

Notice that neither answer replaces the other. One gets $210 back this month. The other could stop $1,100 from leaking next time.

## What each one costs

Baremetrics goes by revenue, and we go by traffic. So the answer depends on which of those you have more of. Baremetrics prices below are per month, billed yearly.

| Company | PulseARR, monthly | Baremetrics | Baremetrics with Recover |
|---|---|---|---|
| $8K MRR, 10,000 events | $9 | $0 | $129 |
| $25K MRR, 100,000 events | $19 | $49 | $178 |
| $60K MRR, 200,000 events | $29 | $189 | $318 |

An event is a page view, a goal or a sign-in. The first row uses Baremetrics' build-your-own plan, which is [free up to $180K in yearly revenue](https://baremetrics.com/pricing-build-your-own).

That first row matters. **If you're small and only want subscription metrics, Baremetrics costs you nothing.** Our own free plan covers your first 2,500 events in total, which is enough to try it and not enough to live on. You'd be paying our $9 for the website side.

You can check both on [Baremetrics' pricing page](https://baremetrics.com/pricing) and [ours](https://pulsearr.com/pricing/). PulseARR is in private beta and free while that lasts, though there may be a short wait to get in.

## What Baremetrics does better

- **Getting money back.** We show failed payments in a live feed. Baremetrics does something about them.
- **Asking people why.** PulseARR shows the cancellation reason Stripe recorded, if there is one. Baremetrics runs the whole conversation. We have a list of [other tools that do this](#best-churn-management-software) too.
- **Billing tools.** If you use Chargebee, Recurly or the App Store, we can't help you, and Baremetrics can.
- **Planning.** It has forecasts that include your costs, and benchmarks. We have neither.

## What PulseARR does better

- **The marketing side.** Visitors, sources, campaigns, countries and first pages sit next to new MRR.
- **Retention by channel.** You can compare how long Google customers stay against Product Hunt customers, without tagging anyone by hand.
- **Price at higher revenue.** Going from $300K to $3M in yearly revenue doesn't change our bill.
- **Nothing to pass along.** With Baremetrics you could store a source on each Stripe customer and filter by it, and [it does import those fields](https://help.baremetrics.com/frequently-asked-questions/bring-in-stripe-metadata). You'd have to build that part first. Our guide to [Stripe checkout metadata](#stripe-checkout-metadata) shows how if you'd like to.

One limit to know about: we give all the credit to the first visit. If you want credit shared across several ads and emails, neither tool does that.

## Should you use both?

It makes sense for some companies. Say you have $40,000 in MRR, you lose $800 a month to failed cards, and you spend $3,000 a month on marketing. Recover has enough to work with, and so do we.

If you can only pick one, look at where the bigger leak is. Write down your unrecovered failed payments from last month. Under that, write what you spent on marketing you couldn't connect to a customer. Start with the larger number.

## FAQs

### Can PulseARR replace Baremetrics?

For metrics, often yes, if you're on Stripe. For payment recovery, cancellation surveys or forecasting, no.

### Can Baremetrics track marketing channels?

It can filter customers by a source that's already saved on them. It doesn't follow visitors on your website, so the saving is up to you.

### Will both tools show the same MRR?

They should be close. Differences usually come from coupons, late invoices and currencies. In PulseARR, a coupon lowers MRR for as long as it lasts, and an invoice more than 30 days late stops counting.

### Does either one change anything in my Stripe account?

PulseARR can't, because its access is read-only. With Baremetrics, if you turn on automatic discount offers in Cancellation Insights, those apply a discount in Stripe. Look at what each tool asks for when you connect it.

### What if I already know where my customers come from?

Then you may not need us. If every customer arrives through a sales call, a tool that recovers payments will do more for you.

## Look at both demos side by side

Neither demo needs an account. Open [Baremetrics' demo](https://demo.baremetrics.com/) and [ours](https://app.pulsearr.com/demo) in two tabs, and try to answer one real question you had this month. The tab where you find it faster is a pretty good hint.
