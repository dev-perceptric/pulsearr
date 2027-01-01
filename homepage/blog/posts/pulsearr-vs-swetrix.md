---
title: PulseARR vs Swetrix (2027)
description: Both tools read your Stripe revenue. Compare how PulseARR and Swetrix count MRR, match customers to visits, handle cookies and price bigger sites.
publish: 2027-01-28T10:51:00-05:00
---

Very few analytics tools will connect to your Stripe account and put the money next to your traffic. PulseARR and Swetrix both do, and both cost $19 a month at 100,000 events. So this comparison needs to go a little deeper than most.

Here's where we'd land. **Pick Swetrix if you want to avoid cookies, use Paddle, or would like funnels, error tracking and revenue in one tool. Pick PulseARR if revenue is the main reason you're looking, and you want to follow subscriptions by channel over months.**

One of these is ours. We make PulseARR, and we've tried to give Swetrix the credit it has earned, which is a lot. Our facts about it come from its website, documentation and price list, checked on January 1, 2027. We haven't run it ourselves.

## At a glance

| | PulseARR | Swetrix |
|---|---|---|
| 10,000 events | $9 | $19 (smallest size) |
| 100,000 events | $19 | $19 or $39 |
| 500,000 events | $49 | $49 or $109 |
| 1 million events | $69 | $79 or $179 |
| Free option | 2,500 events, no time limit | 14-day trial, or host it yourself |
| Websites | Up to 20 | 10 on Standard, 100 on Plus |
| Team | Everyone | 10 on Standard, 25 on Plus |
| Payment tools | Stripe | Stripe, Paddle, and an API for the rest |
| Cookies | A few first-party ones | None |
| Funnels | No | Yes |
| Errors and page speed | No | Yes |
| Session replay, A/B tests | No | Plus |
| Subscription metrics | 17, including churn and retention | MRR and average order value |
| Open source | No | Yes |

## How they count your revenue

![Swetrix's web analytics features, as shown on its homepage](images/swetrix.webp)

With Swetrix, you [add a read-only key](https://swetrix.com/docs/analytics-dashboard/revenue-tracking) from Stripe or Paddle, and it collects sales, subscriptions and refunds every 30 minutes. Revenue appears as bars on your traffic chart, with refunds stacked on top. Next to that you get total revenue, average order value, MRR and a list of transactions. A project can only use one source at a time, so a shop that takes both Stripe and Paddle would have to choose.

PulseARR reads Stripe alone, and everything starts from the subscription. Each customer has an amount they're worth per month, and each change to it is sorted into new, expansion, contraction, churned or reactivation MRR.

![MRR and what changed it each week in the PulseARR live demo](images/pulsearr-revenue.webp)

### Ask how MRR is worked out

Two tools can show two different MRR figures for the same business, and both can be reasonable. What matters is knowing the rules. These are ours:

- A yearly plan counts as one twelfth each month.
- A coupon lowers MRR for as long as it lasts.
- Trials and one-time fees count as zero.
- A subscription stops counting when an invoice is more than 30 days late, and counts again once it's paid.

Swetrix's revenue page lists MRR as one of its totals, and when we read it, it didn't explain how yearly plans, coupons or late payments are treated. That doesn't mean it's wrong. It means you should test it, and there's an easy way.

Take one month and a small, made-up customer list like this:

| Customer | Plan | Counts as MRR |
|---|---|---|
| Acorn | $50 a month | $50 |
| Birch | $600 a year | $50 |
| Cedar | $80 a month with 25% off | $60 |
| Dogwood | $40 a month, still on trial | $0 |
| Elm | $300 setup fee, no plan | $0 |
| **Total** | | **$160** |

Now find five real customers of yours with those same shapes, and work out the total by hand. Then see which tool gets there. If one of them is off, you'll know which rule it treats differently.

## Matching a payment to a visit

Both tools work best when your checkout passes an ID along to Stripe. In Swetrix, you ask its script for a profile ID and include it with the payment. In PulseARR you do the same with a visitor ID.

They differ in how long that ID means something. Swetrix is cookieless, and its visitor profiles are based on an anonymous code that [resets every month](https://swetrix.com/data-policy). If someone first visits on March 28 and pays on April 9, the two halves have different codes. You can pass your own user ID to get around it, and Swetrix says you'd need consent for that.

PulseARR stores its ID in a first-party cookie, so those twelve days don't matter. If the ID goes missing anyway, it looks for a signed-in visitor with the same email as the Stripe customer, and it tells you which method it used.

So here's the trade. Swetrix asks less of your visitors, and it will lose the thread on slower buyers. We hold on to the thread, and you may need a consent banner for it. If most of your customers pay within a few days of finding you, this matters much less than it sounds.

## Churn by channel

This is the part we'd look at hardest, because it changes what you do next.

Imagine two sources that each brought $500 of new MRR in January. By April, one of them still has $450 and the other has $150. In January's report they're equal. If you only ever look at new revenue, you'd put the same effort into both.

In PulseARR, each channel has new MRR, churned MRR and current MRR in neighboring columns. A second view called "Who stays" shows how many customers from each channel are still paying after a few months, and leaves out anyone too new to judge fairly.

Swetrix's revenue docs cover sales, subscriptions, refunds and MRR over time, and you can use your usual traffic filters with them. We didn't find churn or retention by channel described there. If that's important to you, ask them before you start the trial.

## What you'd pay as you grow

At 100,000 events it's a draw, as long as Swetrix's Standard plan has what you need. Past that, here's how it goes:

- **A startup with 8,000 events:** $9 with PulseARR, $19 with Swetrix, since its sizes begin at 100,000.
- **A company with 12 websites and 400,000 events:** $49 with PulseARR. Standard stops at 10 sites, so Swetrix would be Plus at $109.
- **A team that wants replays and A/B tests at 100,000 events:** $39 for Swetrix Plus. PulseARR doesn't have either, so you'd pay us $19 and then pay someone else as well.

The third case is where Swetrix looks very good. Yearly billing saves 17% there and 20% with us. Live prices are at [swetrix.com/pricing](https://swetrix.com/pricing) and [pulsearr.com/pricing](https://pulsearr.com/pricing/).

And if you can run your own server, Swetrix's Community Edition costs nothing. We don't offer that.

## When we'd send you to Swetrix

- You've decided against cookies, and that's final.
- You sell through Paddle, or through something else you'd connect with an API.
- You want to hear about JavaScript errors and slow pages in the same place.
- You use funnels, feature flags or A/B tests.
- Open code is a requirement for you.
- You don't want to wait. PulseARR is in private beta, and a spot can take a little time.

## When PulseARR makes more sense

- You sell subscriptions on Stripe, and MRR is the number your week revolves around.
- You want net new MRR, retention and lifetime value, as well as the total.
- Your buyers take more than a few weeks to decide.
- You have fewer than 100,000 events, so our $9 plan covers you.
- You'd like to ask Claude or ChatGPT about your MRR through an [MCP server](https://pulsearr.com/mcp/).

## FAQs

### Is Swetrix free?

Its cloud version has a 14-day trial and then costs from $19 a month. The Community Edition is free if you host it on your own server.

### Does Swetrix use cookies?

No, and it doesn't use local storage either. It builds a temporary anonymous code from things like the visitor's IP address, without storing the address.

### Does PulseARR work with Paddle?

Not today. Stripe is the only payment tool it reads, so Swetrix or DataFast would be the one to look at.

### Which is better for a small SaaS?

If you're under 10,000 events and mainly want to know which channel brings subscribers, PulseARR costs less and shows more about it. If you'd also use error tracking and funnels, Swetrix packs more kinds of tools into one bill.

### Can I switch between them later?

Yes, though past visits don't move across, since PulseARR can't import them. Billing history isn't a problem either way, because it's still in Stripe.

## A test worth an hour of your time

Connect both to Stripe with read-only access and compare one thing: the MRR on the first of this month. Then ask each tool which channel your five newest customers came from. An hour with your own data will settle this better than our table can.

You can look around the [PulseARR demo](https://app.pulsearr.com/demo/channels) before you connect anything. If it turns out neither is right, we've compared nine [Swetrix alternatives](#swetrix-alternatives), and [DataFast](#pulsearr-vs-datafast) is usually the next one people check.
