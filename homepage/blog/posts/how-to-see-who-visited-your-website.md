---
title: How to See Who Visits Your Website
description: Learn what you can really find out about your website visitors, from anonymous visits to names and companies, and how to set up each level with care.
publish: 2027-01-31T15:57:00-05:00
---

You can't get a list of names of everyone who visits your website, and no tool can give you one. What you can see depends on how much the visitor has told you, and there are three levels:

1. **Anonymous visitors.** You see what they did, where they came from, and their country and device.
2. **People who told you who they are.** You see their name or email, because they signed up, bought something or filled in a form.
3. **Companies.** You sometimes see which business a visit came from, guessed from the network they used.

Most websites need only the first two, and both are quick to set up. Let's look at what each one shows, how to turn it on, and where to be careful.

## Level 1: see what anonymous visitors do

Every website analytics tool covers this. It's enough to answer most everyday questions: how many people came, what brought them, what they read and where they gave up.

There are two styles, and they feel quite different:

- **Totals.** "412 people came from Google this week." Google Analytics, Plausible and Fathom work mostly this way.
- **One visitor at a time.** "This person came from Google, read three articles and returned on Thursday." Tools such as PulseARR, Matomo and Clicky can show you a list like this.

Both are equally accurate. The second feels more human, because you're reading a story. Here's a made-up visitor as such a tool might show them:

| When | What they did |
|---|---|
| Monday, 9:12 | Came from Google, read "How to price a cleaning job" |
| Monday, 9:16 | Opened the pricing page |
| Thursday, 20:40 | Typed in the address, opened pricing again |
| Thursday, 20:43 | Opened the sign-up page and left |

You don't know who it is. Even so, you've learned something: they came back three days later, in the evening, and something on the sign-up page stopped them. Five more like that, and you'd know what to fix.

**To set it up:** pick a tool, paste its script into the `<head>` of your site, and wait a day. Our guide to [choosing an analytics tool](#how-to-choose-web-analytics-tool) can help if you don't have one yet.

### What about IP addresses?

People often ask for these first. An IP address is the number of the network someone is using. It can hint at a country or a city, and sometimes a company. It won't give you a name, a home address or a phone number, and it may be shared by hundreds of people in one office.

In many countries it also counts as personal data, so there are rules for storing it. For most websites there's nothing useful to do with one.

## Level 2: put names to people who sign in

Once someone creates an account, you know who they are. They've told you. If you connect that to their visits, you can see what they read before they signed up.

Most tools that show individual visitors have a small command for this. In PulseARR, your website runs it after someone signs up or signs in:

```js
pulsearr("identify", {
  user_id: user.id,
  email: user.email,
  name: user.name
})
```

From then on, their earlier anonymous visits in that browser belong to a named person. If they pay with the same email, their subscription is added as well.

Not every tool is meant for this. Google's rules [don't allow names or email addresses](https://support.google.com/analytics/answer/6366371) in Google Analytics. You can send it an anonymous user ID from your database instead, and look up the person on your side.

No accounts on your website? You still have a few ways to learn names:

- **A contact form** that saves the page people were on when they wrote to you
- **A newsletter sign-up,** where tagged links show you who clicks
- **A live chat** that asks for a name at the start

With each, people choose to tell you, which makes the conversation that follows much more pleasant.

## Level 3: see which companies visit

If you sell to businesses, you may want to know that someone at a certain company has been reading your pricing page. Company identification tools compare a visitor's network with a database of businesses.

This works best for visits from an office. Someone at home, on a phone or using a VPN usually can't be matched, so expect to see only part of your traffic. As of December 29, 2026:

- **[Leadfeeder](https://www.leadfeeder.com/pricing/)** has a free plan that shows the last 100 companies each month.
- **[Snitcher](https://www.snitcher.com/pricing)** starts at $49 a month, billed yearly, with a 14-day trial.
- **[RB2B](https://www.rb2b.com/pricing)** goes a step further for visitors in the United States and tries to name the person. Its own pricing table puts coverage at 15 to 20% on its Starter and Pro plans.

Think about whether you'd use it. Company names help when a salesperson will follow up on them this week. If people sign up on your website by themselves, as they do with most small SaaS products, a list of companies tends to sit unread.

Naming individual people who never introduced themselves is a bigger step. The rules are strict in many places, and visitors may feel watched. We'd talk to a lawyer before turning that on, and we compare these tools with their limits in our guide to [visitor tracking software](#best-website-visitor-tracking-software).

## Which level do you need?

| You want to | Level | Start with |
|---|---|---|
| Know if your marketing brings anyone | 1 | Any simple analytics tool |
| See why people leave without signing up | 1 | A tool with individual visits, or recordings |
| Know what customers read before they bought | 2 | A tool that connects visits to sign-ins |
| Give a sales team companies to call | 3 | Leadfeeder or Snitcher |
| Find out who one particular visitor was | None | Invite people to say hello instead |

That last row deserves a word. When one mysterious visitor keeps coming back, curiosity is natural. The best tool is a friendly line on the page: "Questions? I'm Sam, and I answer these myself." Some of them will.

## Look after the people behind the visits

Your visitors didn't come to be studied. A few habits keep you on the right side of both the law and good manners:

- **Ask before setting cookies where you need to.** In the EU and UK, analytics cookies usually need consent first. A lawyer can tell you what applies to you.
- **Name your tools in your privacy policy,** in words people understand.
- **Keep only what you use.** If you never open last year's visitor records, you don't need them.
- **Don't surprise people.** "I saw you reading our pricing page last night" will lose you a customer. "Happy to answer any questions about pricing" says the same thing kindly.
- **Be ready to delete.** Know how to remove one person's data before anyone asks.

## What you'll never see

It's good to know the limits, so you don't go looking for a tool that removes them:

- **People who block scripts** or decline cookies. They may be counted in part, or not at all.
- **The same person on two devices,** until they sign in on both.
- **What they did on other websites.** You see only your own.
- **Who recommended you.** If a colleague shared your link in a chat, it looks like someone typed your address. A short question at sign-up, such as "How did you first hear about us?", fills in some of that.

Put together, the gaps mean that any visitor list is a sample. Use it to spot patterns, and avoid drawing conclusions about one person.

## FAQs

### Can I see who visited my website for free?

Yes, at the first level. Google Analytics and Umami's free plan show anonymous visits and sources. Leadfeeder's free plan adds some company names. Seeing named people for free only works for those who sign up or contact you.

### Can I find out the names of visitors who didn't sign up?

Generally not. A few tools try to match some US visitors to real people, with partial coverage and clear privacy questions. For everyone else, there's no reliable way.

### Can website owners see my name when I visit?

Not from the visit alone. They see things such as your country, device and pages. They'd know your name if you sign in, fill in a form or click a personal link in an email they sent you.

### Does Google Analytics show who visited my website?

It shows how many people came, where from and what they did, without names. Google's policy forbids sending names or email addresses to it.

### How can I see who visited a specific page?

Open the pages report in your tool and choose the page. Tools that list individual visitors can often show who opened it, with names for those who've signed in.

## Start by watching five visits

Install a tool that shows individual visits, wait until tomorrow, and read five of them from beginning to end. You'll be surprised by how much you learn without knowing anyone's name.

We make PulseARR, which covers the first two levels and adds what each person pays if you bill through Stripe. It doesn't name the companies behind anonymous visits. You can read through sample visitors in the [live demo](https://app.pulsearr.com/demo), where the anonymous ones have made-up names such as "Calm Otter".
