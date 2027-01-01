---
title: How to Pass a Visitor ID to Stripe Checkout
description: Send a visitor ID to Stripe Checkout with metadata, using working code for Node, Next.js and Python, plus Payment Links and a way to test the result.
publish: 2027-01-30T10:45:00-05:00
---

When someone pays on Stripe's checkout page, they've left your website, and the record of how they found you stays behind. Passing a visitor ID along closes that gap. Your analytics tool gave this browser an ID on the first visit, so if Stripe has the same ID, you can match the payment to the visit with certainty.

The whole change is one extra field when your server creates the Checkout Session:

```js
subscription_data: {
  metadata: { pulsearr_visitor_id: visitor }
}
```

Below you'll find the full version for a few languages, the mistakes that make it fail without any error, and a way to check that it works. We'll use the cookie from PulseARR, which is our product. The same steps work with any tool that keeps its ID in a first-party cookie, and you'd only swap the names.

## How the pieces fit

1. On the first visit, the PulseARR script puts a random ID in a cookie called `pulsearr_visitor_id`, on your own domain.
2. The visitor clicks "Subscribe", and their browser sends that cookie to your server with the request.
3. Your server reads the cookie and adds it to the Checkout Session as metadata.
4. Stripe saves the metadata on the subscription it creates.
5. PulseARR reads the subscription and finds the visitor with the same ID.

Metadata is a set of labels for your own use. Customers don't see it, and Stripe [doesn't act on it](https://docs.stripe.com/metadata), so adding one can't change what anyone is charged.

## Node with Express

```js
import express from "express"
import cookieParser from "cookie-parser"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const app = express()
app.use(cookieParser())

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

app.post("/checkout", async (req, res) => {
  const cookie = req.cookies.pulsearr_visitor_id
  const visitor = UUID.test(cookie ?? "") ? cookie : null

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.PRICE_ID, quantity: 1 }],
    success_url: "https://yoursite.com/welcome",
    cancel_url: "https://yoursite.com/pricing",
    subscription_data: {
      metadata: visitor ? { pulsearr_visitor_id: visitor } : {}
    }
  })
  res.redirect(303, session.url)
})
```

Two details are worth keeping when you adapt this.

The regular expression checks that the value looks like an ID. Anyone can edit a cookie in their own browser, and this keeps junk out of your Stripe account.

The `visitor ? ... : {}` part means a missing cookie changes nothing. Some people block scripts or decline cookies, and they should still be able to pay you. If you have to choose between perfect data and a payment, take the payment.

## Next.js App Router

In a route handler, read the cookie with Next's own helper:

```js
import { cookies } from "next/headers"
import { stripe } from "@/lib/stripe"

export async function POST() {
  const visitor = (await cookies()).get("pulsearr_visitor_id")?.value

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.PRICE_ID, quantity: 1 }],
    success_url: "https://yoursite.com/welcome",
    subscription_data: {
      metadata: visitor ? { pulsearr_visitor_id: visitor } : {}
    }
  })
  return Response.redirect(session.url, 303)
}
```

The 303 matters: it tells the browser to open Stripe's page as a normal visit after the form was posted. And `@/lib/stripe` is wherever you already create your Stripe client. You can add the same ID check as in the Express version.

## Python with Flask

```python
import os
import stripe
from flask import Flask, redirect, request

stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
app = Flask(__name__)

@app.post("/checkout")
def checkout():
    visitor = request.cookies.get("pulsearr_visitor_id")
    session = stripe.checkout.Session.create(
        mode="subscription",
        line_items=[{"price": os.environ["PRICE_ID"], "quantity": 1}],
        success_url="https://yoursite.com/welcome",
        subscription_data={
            "metadata": {"pulsearr_visitor_id": visitor} if visitor else {}
        },
    )
    return redirect(session.url, code=303)
```

In Django, the only difference is `request.COOKIES.get("pulsearr_visitor_id")`. Ruby, PHP and Go follow the same pattern, because the field names come from Stripe's API and stay the same everywhere.

## Why `subscription_data`, and not plain `metadata`?

A Checkout Session has its own `metadata` field, and it looks like the natural home for this. If you put the ID there, it stays on the session. Stripe's docs explain that metadata [isn't copied to related objects](https://docs.stripe.com/metadata) automatically, apart from a short list of exceptions. The subscription ends up empty, and no error tells you so.

Here's where each field goes:

| You set this on the Checkout Session | Stripe saves it on |
|---|---|
| `metadata` | The Checkout Session only |
| `subscription_data.metadata` | The subscription |
| `payment_intent_data.metadata` | The payment, for one-time purchases |
| `client_reference_id` | The Checkout Session only, up to 200 characters |

PulseARR looks for the ID on the subscription or on the customer, so `subscription_data.metadata` does the job.

## If you don't use Checkout Sessions

**You create subscriptions yourself,** for example with Stripe Elements. Add the same label when you create the subscription or the customer:

```js
await stripe.subscriptions.create({
  customer: customerId,
  items: [{ price: priceId }],
  metadata: visitor ? { pulsearr_visitor_id: visitor } : {}
})
```

**You use Payment Links or a pricing table.** There's no server code to change, since Stripe creates the session for you. You can pass the ID as a [`client_reference_id` in the link](https://docs.stripe.com/payment-links/url-parameters), which accepts letters, numbers, dashes and underscores:

```js
const id = document.cookie.match(/(?:^|; )pulsearr_visitor_id=([^;]+)/)?.[1]
if (id) {
  document.querySelectorAll('a[href^="https://buy.stripe.com/"]').forEach((a) => {
    const url = new URL(a.href)
    url.searchParams.set("client_reference_id", id)
    a.href = url.href
  })
}
```

Run it after the page has loaded and the visitor has accepted cookies, if you ask. That reference stays on the session, so you need one more step: a webhook that copies it to the subscription when the checkout is complete.

```js
if (event.type === "checkout.session.completed") {
  const session = event.data.object
  if (session.subscription && session.client_reference_id) {
    await stripe.subscriptions.update(session.subscription, {
      metadata: { pulsearr_visitor_id: session.client_reference_id }
    })
  }
}
```

Updating metadata adds your label and leaves the others alone, so nothing you've already stored gets lost. If a webhook sounds like more than you want to run, matching by email is a reasonable fallback, and we describe that in [connecting Stripe to your channels](#stripe-revenue-attribution).

## When the cookie doesn't reach your server

If `visitor` is always empty, it's almost always one of these:

- **Your API is on another domain.** The cookie covers `yoursite.com` and its subdomains. A backend at `yourapp.fly.dev` never receives it. Send the value in the request body instead.
- **Your API is on a subdomain and you call it with `fetch`.** Browsers leave cookies out of those requests unless you add `credentials: "include"`, and your server has to allow it.
- **You're testing on localhost.** The script doesn't run there, so there's no cookie. Add one by hand in your browser's developer tools.
- **The visitor hasn't agreed to cookies yet.** With a consent banner, no ID exists until they accept.

## Check that it works

Use Stripe's test mode, and give yourself ten minutes:

1. Open your website and find `pulsearr_visitor_id` in your browser's developer tools, under cookies. Copy the value.
2. Subscribe with the test card `4242 4242 4242 4242`.
3. Open the new subscription in the Stripe Dashboard and scroll to **Metadata**. You should see `pulsearr_visitor_id` with the same value.
4. If it isn't there, open the Checkout Session. Finding it there means you used `metadata` where you needed `subscription_data.metadata`.

After you go live, open a recent subscription every month or so and check that the label is still there. You can also [search the Dashboard](https://docs.stripe.com/dashboard/search) for `metadata:pulsearr_visitor_id=` followed by an ID. Deploys and redesigns have a way of dropping small details like this one.

## FAQs

### How much metadata can I add in Stripe?

Up to 50 labels on each object. Names can be 40 characters long and values 500. An ID takes up one of those, so there's plenty left for your own.

### Is it safe to store a visitor ID in Stripe?

A random ID says nothing about the person by itself. It does link a payment to browsing history, so treat it as personal data and mention it in your privacy policy. Stripe asks you never to put card or bank details in metadata.

### Can I add the visitor ID after someone has paid?

Yes, by updating the subscription's or customer's metadata. You'd need to know the ID, though, so it only works if you saved it somewhere at sign-up.

### Does this work with free trials?

Yes. The subscription exists from the day the trial starts, so the label is there before the first charge.

## Nearly done

This is the fiddliest part of connecting revenue to marketing, and you only do it once. If you still have sources to sort out, our [UTM guide](#utm-parameters) is a good next read, because a matched customer is most useful when you can tell which link they clicked.

If you'd rather hand the job over, PulseARR's setup page has a ready-made prompt for AI coding agents that covers this step. You can [look around the demo](https://app.pulsearr.com/demo) before you touch any code.
