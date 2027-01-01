---
title: How to Connect Stripe Revenue to Marketing Channels
description: Three ways to do Stripe revenue attribution, by hand, with metadata or with a tool, including a script that adds up your monthly revenue by channel.
publish: 2027-01-15T18:51:00-05:00
---

Stripe can tell you that a new customer pays $49 a month. Ask it what made that person look you up in the first place, and it has nothing to say, because the story started on your website days or weeks before the card came out.

To fix that, you need one shared piece of information: something that appears both in your visitor records and in Stripe. You can add it three ways. Match people by hand, save the channel in Stripe's metadata when they subscribe, or let a tool carry a visitor ID for you. This guide walks through all three, starting with the one you can finish today.

We make PulseARR, which belongs to the third group, so keep that in mind when we get there. The first two cost nothing and don't involve us.

## Which method fits you?

| Method | Good when | Setup | Weak spot |
|---|---|---|---|
| By hand, in a spreadsheet | You get fewer than about 10 new customers a month | An hour, then about 30 minutes a month | It stops being fun quickly |
| Metadata you write yourself | You have a developer and want the answer in your own data | Half a day to a day | You build and maintain the report |
| A tool that reads Stripe | You want it to stay current without anyone's time | Around an hour | A monthly bill, and another script on your site |

The number of customers matters more than the size of your business. With six new customers a month, a spreadsheet will teach you more than any dashboard, since you'll read every name.

## Method 1: match customers by hand

You need two lists that share an email address.

1. **Get your customers out of Stripe.** The Customers page in the Dashboard has an export button. Keep the email, the date created and the plan.
2. **Get your sign-ups out of your own database,** with the email and whatever you know about the source. If you ask "How did you hear about us?", include the answer. If you don't save anything about the source yet, our guide to [tracking where sign-ups come from](#track-signup-source) has a small snippet to start with.
3. **Put each list on its own tab** and join them on the email.

If your Stripe export is on a tab called `Stripe` with emails in column A, and your sign-ups are on `Signups` with emails in A and the source in D, this formula fetches the source:

```
=XLOOKUP(LOWER(TRIM(A2)), Signups!A:A, Signups!D:D, "Unknown")
```

For it to work, clean the emails on the `Signups` tab the same way, with lowercase letters and no stray spaces. A single space at the end is enough to break a match, and it's hard to spot by eye.

Then make a pivot table with the source in the rows and the sum of monthly revenue in the values. Turn yearly plans into months first by dividing by 12, or one annual customer will make a channel look twelve times better than it is.

You'll be left with an "Unknown" row. Try searching your inbox for those people before giving up on them. Early customers often wrote to you before they paid, and their first email tends to say how they found you.

## Method 2: save the channel in Stripe metadata

Metadata is a set of labels you can attach to things in Stripe, such as a customer or a subscription. Customers never see it. Stripe allows [50 labels on each object](https://docs.stripe.com/metadata), with up to 500 characters in each value, so there's plenty of room for where someone came from.

The idea is that your website remembers a visitor's first source in a cookie, your server reads it at checkout, and Stripe stores it with the subscription:

```js
const session = await stripe.checkout.sessions.create({
  mode: "subscription",
  line_items: [{ price: priceId, quantity: 1 }],
  success_url: "https://yoursite.com/welcome",
  subscription_data: {
    metadata: {
      first_source: first.source || "unknown",
      first_page: first.page || "unknown"
    }
  }
})
```

Here `first` is whatever you saved when the person arrived. Notice that the labels sit inside `subscription_data`. That's the part people trip over. A label added to the Checkout Session itself stays on the session, because Stripe [doesn't copy metadata between objects](https://docs.stripe.com/metadata) except in a few listed cases. Your subscription would end up with no source at all, and nothing would warn you.

Once a few weeks of subscriptions carry the label, a short script gives you the report:

```js
import Stripe from "stripe"
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

const PER_MONTH = { day: 365 / 12, week: 52 / 12, month: 1, year: 1 / 12 }
const totals = {}

for await (const sub of stripe.subscriptions.list({ status: "active", limit: 100 })) {
  const source = sub.metadata.first_source || "unknown"
  for (const item of sub.items.data) {
    const { unit_amount, recurring } = item.price
    const monthly = unit_amount * (item.quantity ?? 1)
      * PER_MONTH[recurring.interval] / recurring.interval_count
    totals[source] = (totals[source] || 0) + monthly / 100
  }
}
console.table(totals)
```

It's a starting point, and it has limits you should know about. It ignores discounts, it leaves out subscriptions that are past due, and it assumes one currency with two decimals and a flat price. If you use tiers or usage-based prices, `unit_amount` is empty and those need their own handling. Our guide to [calculating MRR from Stripe](#calculate-mrr-stripe) covers the finer points.

Run it with a restricted key that can only read subscriptions. That way, a leaked key can't change anything.

## Method 3: let a tool join the two

With a tool, you add a script to your website and connect your Stripe account. The script gives each visitor an ID, and the tool finds the matching customer when they pay.

There are two ways to find that match, and it's worth asking any vendor which they use:

- **An ID passed through checkout.** Your server sends the visitor's ID to Stripe, so there's nothing to guess. We have a [code walkthrough for this step](#stripe-checkout-metadata).
- **The same email in both places.** Someone signs in to your product with the email they pay with. It needs less code. It fails when those two emails are different, which happens often when a company card pays.

PulseARR does both, and prefers the ID when it has one. Each customer's page says which kind of match it was. It reads Stripe with read-only access and credits the first visit, then shows new MRR, churned MRR and current MRR beside each channel. (MRR is monthly recurring revenue, what your subscriptions bring in each month.)

It only reads Stripe. If you also take payments through PayPal, Paddle or an app store, you'd want a tool that covers those, and our list of [revenue attribution software](#best-revenue-attribution-software) has several.

## What to check before you trust the report

Whichever route you take, four small tests will tell you whether the numbers hold up:

- **The total matches Stripe.** Add up every channel, including "unknown". If the sum is different from your MRR, something is missing or counted twice.
- **"Unknown" is shrinking.** Everyone who subscribed before you started will land there. Look at new customers only, and the share should fall month by month.
- **One customer you know looks right.** Pick someone whose story you remember and check their row.
- **Your own tests are gone.** A few $0 or fully discounted test accounts can make "direct" look busier than it is.

Say a made-up company has $6,200 in MRR, of which $3,900 came before it began tracking. Of the $2,300 that came afterwards, $2,070 has a source and $230 doesn't. The full report would show 67% unknown ($4,130 of $6,200), which looks awful. Among customers who joined since tracking began, 90% of the money has a source. Same data, and a very different feeling once you look at the right part of it.

## FAQs

### Can Stripe show where my customers came from?

Not by itself. Stripe records the payment and what you choose to send with it. If you add a source as metadata, you can see it on the subscription and search for it in the Dashboard.

### Do UTM tags work with Stripe Payment Links?

Partly. Stripe [lets you add UTM tags](https://docs.stripe.com/payment-links/url-parameters) to a payment link, and passes them on to your confirmation page if you redirect people there after they pay. Your own page then has to record them.

### Can I add a source to customers I already have?

Yes. You can edit metadata on existing customers and subscriptions in the Dashboard or through the API. It's a nice job for a slow afternoon if you have 40 customers and remember most of their stories.

### Should I save the source on the customer or the subscription?

The subscription is easier with Checkout, because you can set it in the same request. The customer makes sense if one person may hold several subscriptions over time. Saving it on both does no harm.

## Start with the customers you already have

Before you write any code, open your ten newest customers in Stripe and try to write a source next to each one from memory, email and sign-up answers. You'll learn which of these methods you need, and you may already spot a pattern.

If you'd like to see the finished version, our [demo account](https://app.pulsearr.com/demo) shows sample Stripe customers sorted by the channel that brought them.
