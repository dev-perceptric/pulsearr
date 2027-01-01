---
title: How to Track SaaS Revenue in Google Analytics 4
description: Set up GA4 revenue tracking for a SaaS step by step, with code for the first payment, refunds and renewals, plus where subscriptions still break it.
publish: 2027-01-17T17:14:00-05:00
---

GA4 learns about revenue in one way: you send it an event called `purchase` with an amount and a currency. Set that up for the first payment, and you'll see revenue by channel the next day.

For a shop, that's the whole story. For a subscription, it's the first of about three steps, because most of the money arrives later, when nobody has your website open. This guide covers the first payment, refunds and renewals, and then it's frank about what you still won't have at the end.

You'll need someone who can edit your website's code and your Stripe webhook handler. Steps 1 to 3 take a couple of hours. Step 4 is harder, and plenty of teams skip it for good reasons.

## Before you start: what GA4 can and can't count

GA4's Total revenue adds up `purchase` events, in-app purchases, app store subscriptions and ad income, [minus refunds](https://support.google.com/analytics/answer/12923437). Nothing in there knows what a web subscription is. A $49 first payment and a $49 renewal are both only "a purchase".

So decide what you want before you write any code:

| Your question | What to send |
|---|---|
| Which channels bring new customers? | First payments only |
| How much cash came in by channel? | First payments and renewals |
| What's our MRR by channel? | GA4 doesn't calculate this, so plan for another tool |

We'd suggest starting with the first row. It's the most useful, and it's the one GA4 handles well.

## Step 1: Send the first payment

The cleanest place is the page people land on after paying. If you use Stripe Checkout, that's your success page.

Have your server look up the finished checkout session, then print the real numbers into the page. That way the amount always comes from Stripe, and a coupon or a tax rule can't throw it off.

```html
<script>
  gtag("event", "purchase", {
    transaction_id: "in_1AbCdEf",
    value: 49.00,
    currency: "USD",
    items: [
      { item_id: "pro_monthly", item_name: "Pro, monthly", price: 49.00, quantity: 1 }
    ]
  });
</script>
```

A few details decide whether this works:

- **`transaction_id` has to be unique to each payment.** Stripe's invoice ID is ideal. GA4 [removes duplicates that share an ID](https://support.google.com/analytics/answer/12313109), so someone who reloads the page isn't counted twice. Never send it empty, because GA4 would treat every empty one as the same purchase.
- **`value` needs `currency` beside it.** Without a currency, Google says the revenue [won't be calculated properly](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#purchase).
- **`value` should leave out tax and shipping.** If you charge VAT, send the amount before it.
- **Free trials shouldn't send `purchase`.** Send your own event, such as `trial_started`, and keep `purchase` for real money.

If your plans are yearly, send what was paid. You could divide it by 12, but then GA4 would never match a single payment in Stripe, and the next person to look would be lost.

## Step 2: Stop Stripe from taking the credit

With hosted checkout, your customer leaves for stripe.com and then comes back. Analytics tools can read that as a visit sent by Stripe.

GA4 has a setting for it. Open **Admin**, then **Data streams**, and pick your website. Choose **Configure tag settings**, then **Show all**, then [**List unwanted referrals**](https://support.google.com/analytics/answer/10327750). Add `checkout.stripe.com` there, along with any other payment page you use.

## Step 3: Send refunds

A refund uses the same transaction ID, so GA4 knows which purchase to reduce:

```js
gtag("event", "refund", {
  transaction_id: "in_1AbCdEf",
  value: 49.00,
  currency: "USD"
});
```

The catch is that refunds happen in your Stripe dashboard, so there's no page on your site to run this from. You'd send it from your server with the method in the next step. If you refund two customers a month, it may be easier to accept the small difference.

## Step 4: Send renewals from your server

This is the tricky part, so take it slowly.

GA4 recognizes a browser by a random code called the client ID. To connect a renewal to the person who first visited, you need to save that code when they sign up. Here's how to read it in the browser:

```js
gtag("get", "G-XXXXXXX", "client_id", (clientId) => {
  // Send clientId to your server with the sign-up form
});
```

Save it on the Stripe customer, for example as metadata named `ga_client_id`. Then, when Stripe tells you an invoice was paid, pass it on through Google's [Measurement Protocol](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events), which is a way for servers to send events:

```js
// In your Stripe webhook, after the signature has been checked
if (event.type === "invoice.paid") {
  const invoice = event.data.object;
  if (invoice.billing_reason === "subscription_cycle") {
    const customer = await stripe.customers.retrieve(invoice.customer);
    const clientId = customer.metadata?.ga_client_id;
    if (clientId) {
      await fetch(
        `https://www.google-analytics.com/mp/collect?measurement_id=${GA_ID}&api_secret=${GA_SECRET}`,
        {
          method: "POST",
          body: JSON.stringify({
            client_id: clientId,
            events: [{
              name: "subscription_renewed",
              params: {
                transaction_id: invoice.id,
                value: invoice.amount_paid / 100,
                currency: invoice.currency.toUpperCase()
              }
            }]
          })
        }
      );
    }
  }
}
```

`billing_reason` is how Stripe separates a renewal from a first invoice. Dividing by 100 is right for dollars and euros. Currencies without cents, such as the Japanese yen, shouldn't be divided.

Notice that the event is called `subscription_renewed`, and that's on purpose. If you called it `purchase`, every renewal would look like a new sale, and a Google Ads campaign using purchases as its goal could start learning from customers you already had. The trade-off is that a custom event isn't added to Total revenue, so you'd read it in its own report.

If you're building this from scratch today, have a look at Google's Data Manager API as well. The Measurement Protocol still works and Google says it has no plans to retire it, but the newer one is what it [recommends for new server connections](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events).

## Step 5: Check that it's working

Make a small real purchase, or use a full test of your checkout on your live site. Then look in these places, in this order:

1. **Reports, then Realtime.** The event usually appears within a few minutes.
2. **Monetization, then Transaction ID.** This report lists each ID, so you can compare it with Stripe line by line.
3. **Acquisition, then Traffic acquisition.** Total revenue is the last column. Give it a day or two, since GA4 [can take 24 to 48 hours](https://support.google.com/analytics/answer/11198161) to finish processing.

If a topic such as Monetization is missing from your menu, an editor can add it from **Library**, at the bottom of the Reports menu.

## Where subscriptions still break it

You could follow every step above perfectly and still run into these. None of them is a mistake you made.

**Renewals lose their channel.** For a server event to share a session's source, it has to arrive [within 24 hours of that session starting](https://developers.google.com/analytics/devguides/collection/protocol/ga4/use-cases). A renewal comes a month later. Google now files events it can't tie to a session under a label called "unassigned imported".

**Cash isn't the same as MRR.** Here's a made-up month with three new customers:

| Customer | Plan | GA4 revenue | New MRR |
|---|---|---|---|
| A | $49 monthly | $49 | $49 |
| B | $588 yearly | $588 | $49 |
| C | $99 monthly, half price for now | $49.50 | $49.50 |
| Total | | $686.50 | $147.50 |

Customer B makes their channel look twelve times better than customer A's, though both add the same amount to your monthly income.

**Cancellations don't appear.** You could send a `subscription_canceled` event, and you'd have a count. You'd still need to do the math on lost revenue elsewhere.

**Some buyers are missing.** Ad blockers, declined cookies and closed tabs all stop the success page from reporting. Our checklist for [when GA4 and Stripe don't match](#ga4-revenue-discrepancy) shows how to find out which one is costing you the most.

## When to stop building and use something else

A fair rule: if you only need to know which channels bring new customers, steps 1 and 2 are enough. If you find yourself writing step 4, stop and compare the hours with the price of a tool that reads Stripe directly.

We make one of those, PulseARR. It reads your subscriptions, matches each customer to their first visit and puts new and churned MRR beside each channel, with no events to send. It only works with Stripe, and it won't send conversions to Google Ads, so many teams keep GA4 for that. There are others too, and we compare them in our list of [Stripe analytics tools](#best-stripe-analytics-tools).

## FAQs

### Does GA4 track recurring revenue?

Not for web subscriptions. It adds up the purchase events you send. App store renewals are collected for mobile apps, but a renewal billed by Stripe has to be sent from your server.

### Can I connect Stripe directly to GA4?

There's no built-in Stripe connection in GA4. You'd send events from your success page and your webhook, or use a third-party connector that does it for you.

### Why does my GA4 revenue show zero?

The usual causes are a missing `currency`, a `value` sent as text with a dollar sign in it, or an event named something other than `purchase`. Check the event's details in DebugView first.

### Should I send MRR to GA4 instead of the payment?

You can store MRR in a custom parameter next to `value`, and that works well for new customers. Keep `value` as the amount paid, so it can still be compared with Stripe.

## Start with one event

Put the `purchase` event on your success page today and leave everything else for later. You'll have revenue by channel this week, and you'll soon know whether you need more. If you want to see what the finished picture looks like with subscriptions included, [our demo account](https://app.pulsearr.com/demo) is open to look through.
