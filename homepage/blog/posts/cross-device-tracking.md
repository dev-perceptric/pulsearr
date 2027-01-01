---
title: How to Track Users Across Devices Before They Sign Up
description: Nobody can reliably join a phone and a laptop before sign-in. Learn what joins them afterwards, how to set it up, and how to cover the gap until then.
publish: 2027-02-04T09:08:00-05:00
---

Maya sees your product in a LinkedIn post on her phone, on the train. She reads two pages and gets off. That evening she types your name into her laptop, looks around and signs up. To your analytics, that's two strangers: one from LinkedIn who left, and one from Google who became a customer.

So can you join them before she signs up? **Not reliably, and it's wise to be wary of any tool that says you can.** Until Maya tells you who she is, there's nothing that connects the two devices. Once she signs in on both, though, you can join them, and sometimes you can recover that first LinkedIn visit too. This guide shows how, and what to do about the people who never sign in twice.

## Why two devices look like two people

Most analytics tools recognize a browser with a cookie, which is a small note holding a random code. The note lives in one browser. Maya's phone has one code, her laptop has another, and neither knows about the other.

It goes further than devices:

| Situation | How many visitors a tool sees |
|---|---|
| Phone, then laptop | 2 |
| Chrome, then Safari on the same laptop | 2 |
| A link opened inside the LinkedIn app, then the phone's own browser | Usually 2 |
| A normal window, then a private one | 2 |
| Same browser, after clearing cookies | 2 |
| Same browser, next week | 1 with a cookie that lasts, often 2 without cookies |

The third row surprises people. Many apps open links in a small browser of their own, with its own cookies. So one person on one phone can still be two visitors.

## Before sign-in: what you can and can't do

Three methods get mentioned. Here's a fair look at each.

**Guessing from the connection and device.** Some advertising companies match devices that share a home network and similar habits. It's a guess, called probabilistic matching. In an office or a cafe it may join complete strangers. It also raises serious privacy questions, and European regulators say their cookie rules [can cover this kind of technique](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-22023-technical-scope-art-53-eprivacy-directive_en) as well. We wouldn't use it on a SaaS website.

**Google's estimates.** Google Analytics 4 (GA4) can fill some gaps with modeling for larger sites. It gives you better totals. It won't tell you that these two visitors are Maya.

**Giving people a reason to identify themselves early.** This one works, and it's open to everybody. If Maya types her email on her phone to get a checklist or a price quote, you have a link. When she uses the same address on her laptop, you can join the two.

## After sign-in: the method that works

The idea is simple enough. When someone signs in, your site tells the analytics tool, "this browser belongs to user 4812". If it hears the same number from two browsers, it treats them as one person.

### In Google Analytics 4

GA4 calls this [User-ID](https://developers.google.com/analytics/devguides/collection/ga4/user-id). Send it when someone signs in, and on every page while they're signed in:

```js
gtag("config", "G-XXXXXXX", { user_id: "4812" });
```

When they sign out, clear it with `null`:

```js
gtag("config", "G-XXXXXXX", { user_id: null });
```

Then check **Admin > Data display > Reporting identity**. It needs to be on **Blended** or **Observed**, since the third choice, Device-based, ignores the ID.

Three rules to keep:

- **Never use an email address as the ID.** Google doesn't allow anything that identifies a person. Use the number from your database.
- **Don't send an empty ID** or a word such as "guest" for people who aren't signed in. They'd all be merged into one very busy visitor.
- **Don't expect it to fix the past.** GA4 connects what happened earlier [in the same session](https://support.google.com/analytics/answer/9213390). It doesn't go back and rewrite older visits.

That last rule matters here. Maya's LinkedIn visit happened on another device, hours before she had an account. GA4 won't add it to her sign-up.

### In PulseARR

PulseARR, which is our tool, works from the same idea with one call:

```js
pulsearr("identify", { user_id: "4812", email: "maya@example.com" });
```

Someone who signs in on several browsers gets a single profile, with the visits from each. Customers are matched to Stripe through an ID passed along at checkout, or by the same email address.

The limit is the same as everywhere. If Maya never signs in on her phone, that LinkedIn visit stays an anonymous visitor, and her account says Google. And because you're sending an email address here, your privacy policy needs to say so.

## How to get more sign-ins on both devices

If joining depends on signing in, then it pays to make that second sign-in natural. Each of these is useful to your customer as well, which is why they work:

- **Send a welcome email with a button.** Many people read email on their phone. If they tap it and sign in, both devices are linked.
- **Use sign-in links by email.** A link opened on the phone identifies the phone.
- **Make your app pleasant on a phone,** even if it's only a summary page. It gives people a reason to open it there.
- **Offer something small early.** "Email me this comparison" on a pricing page helps those who are reading on the go.

There's one thing to watch. If people share a computer, call your tool's reset when they sign out, so the next person isn't mistaken for the last. In PulseARR that's `pulsearr("reset")`.

## Cover the gap by asking

Here's the cheapest fix of all. Add one optional question to your sign-up form: "How did you first hear about us?"

Maya writes "a post on LinkedIn". Her laptop says Google. Now you have both halves of the story, which no script could have given you.

Compare the two once a month. Here's a made-up example with 50 sign-ups:

| Channel | What analytics says | What people say |
|---|---|---|
| Google search | 24 | 13 |
| Direct | 12 | 2 |
| LinkedIn | 4 | 16 |
| A friend or colleague | 0 | 11 |
| Other | 10 | 8 |

Look at LinkedIn. It's probably four times as important as the report suggests, and search is often just the second step. People's memories aren't perfect, so treat this as a correction and not as the truth. Our guide to the ["how did you hear about us" question](#how-did-you-hear-about-us-survey) has wording that gets better answers.

## How much does this matter for you?

It depends on where people find you and where they buy. Check two numbers in your analytics: the share of *visitors* on phones, and the share of *sign-ups* on phones.

| Visitors on phones | Sign-ups on phones | What it suggests |
|---|---|---|
| 20% | 15% | Small gap, so don't worry |
| 60% | 50% | Mostly the same device, fine |
| 60% | 10% | Many people probably switch, so take phone-heavy channels seriously |

In the last case, be careful with social networks above all. Their visitors are mostly on phones, and their sign-ups may be showing up under search or direct. Before you cut a social channel because "it doesn't convert", ask your customers.

The reverse mistake is possible as well. Not every lost phone visitor turned into a desktop customer. Most of them just left.

## A sensible setup for a small SaaS

1. Send a user ID at every sign-in, and clear it at sign-out.
2. Add the "how did you hear" question to your form.
3. Use tagged links in all your emails, so the jump from phone to laptop keeps its source.
4. Once a month, compare the two lists.
5. Then stop. Anything more tends to cost a lot and add little.

It also helps to know that one cookie can't last forever, even on a single device. Safari removes cookies set by scripts after seven days without a visit. We explain the details in [first-party vs third-party cookies](#first-party-vs-third-party-cookies).

## FAQs

### Can Google Analytics track users across devices?

Yes, for people who sign in, if you send a User-ID. Without one, GA4 counts each browser as a separate user.

### Does the phone's IP address connect it to the laptop?

It can't be trusted for that. Phones change addresses often, and everyone in an office may share one.

### Is cross-device tracking legal?

Linking visits for people who sign in is common, and you should explain it in your privacy policy. Rules differ by country, and consent may be needed, so check with a lawyer before you do more than that.

### Is it the same as cross-domain tracking?

No. Cross-domain tracking follows one browser from one website to another, such as from your site to a shop on a different address. Cross-device is about one person with several browsers.

## Add the question first

The code for sign-ins might take a developer an afternoon. The question on your form takes five minutes, and it's the only part that reaches people like Maya. Do that one today. If you'd like to see what a joined-up history looks like, [open any customer in our demo](https://app.pulsearr.com/demo) and follow their path from the first page on.
