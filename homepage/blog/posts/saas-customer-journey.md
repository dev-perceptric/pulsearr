---
title: What Is a SaaS Customer Journey Map? With Examples
description: A SaaS customer journey map shows the pages and days between discovery and payment. Learn to build one from ten real customers, with two examples.
publish: 2027-02-14T17:45:00-05:00
---

Search for customer journey maps and you'll find beautiful posters. They have five colored stages, a smiling cartoon buyer and a wavy line for emotions. They look great on a wall, and it's hard to say what you'd do differently after reading one.

A more useful map is a plain list of what real customers did: which page they saw first, when they came back, what they read before paying, and how many days it all took. You can make one from ten customers in an afternoon. This guide shows you two examples and the steps to build your own.

## What a customer journey map is

A customer journey is everything that happens between someone hearing about you and becoming a customer, and then staying one. A map is a picture or table of that path, drawn so you can see where people move forward and where they drop out.

For a SaaS, it usually has five parts:

| Part | The question people are asking | Where it tends to happen |
|---|---|---|
| Discovery | Is this about my problem? | A post, an AI answer, a friend's message |
| Evaluation | Would it work for me, and can I afford it? | Pricing, comparison pages, docs |
| Sign-up | Is it worth the effort to try? | Sign-up form, first screen |
| First success | Did it do what I came for? | Inside your product |
| Payment and after | Do I still need this? | Checkout, invoices, cancel page |

The parts are only headings. The value comes from filling them with real pages and real days.

## Example 1: the quick decision

This one is based on a sample customer in the demo of PulseARR, which is our own product. The company, Acme, is pretend, and so is the customer.

| Visit | What happened | What it tells you |
|---|---|---|
| First | Came from a ChatGPT answer, landed on a comparison page, then looked at pricing | They'd already described their problem to someone |
| Second | Came back and signed up | The price wasn't a surprise, because they'd seen it |
| Third | Started paying $99 a month, four days after that first visit | The trial confirmed a choice they'd mostly made |

There's very little to fix in a journey like this. The thing to protect is the comparison page, and the thing to avoid is hiding the price, since this person checked it before they gave an email address.

## Example 2: the slow one

Here's a made-up customer of a payroll tool. Let's call him Tobias.

| Day | What happened | What he was probably thinking |
|---|---|---|
| 0 | Found a post about holiday pay through Google, read it and left | "That answered my question" |
| 12 | Found another of your posts through Google, looked at the homepage for 20 seconds | "Oh, them again" |
| 13 | Opened the pricing page twice | "Would this be cheaper than my accountant?" |
| 13 | Read the help page about switching in the middle of a year | "I'm not sure I can move now" |
| 31 | Typed in the address, started a trial | "New month, let's do it" |
| 44 | Added two colleagues, then paid $79 | "We're using this" |

A funnel report would show this as five visits from two sources and one sale. Read as a story, it points to something you can do. Tobias waited 18 days because he wasn't sure about switching mid-year. If the pricing page had answered that, he might have started on day 13.

That's the kind of finding a journey map is for.

## How to build your own in six steps

### 1. Pick ten recent customers

Choose people who paid in the last month or two, and take them in order, without picking your favorites. Ten is enough to see patterns and few enough to read properly.

### 2. Write down the first visit

For each one, note the source and the first page. If you don't record this yet, ask them directly, and start [tracking your sign-up sources](#track-signup-source) so that the next ten are easier.

### 3. List what they looked at before paying

Keep only pages that suggest a question: pricing, comparisons, help articles, integrations, security. You can skip repeat views of the homepage.

### 4. Count the days

Write the number of days from first visit to sign-up, and from sign-up to first payment. Use the middle value of your ten, called the median, because one person who took eight months would ruin an average.

Say your ten customers took 1, 2, 3, 5, 8, 9, 12, 19, 26 and 41 days to pay. The average is 12.6 days. The median is 8.5, halfway between the fifth and the sixth. The median is closer to what usually happens.

### 5. Ask what nearly stopped them

Send each of the ten one short question: "What almost kept you from signing up?" You'll get perhaps four replies, and they're often the most useful part of the map, because no tool can see hesitation.

### 6. Mark the longest gap

Look at all ten and find where the most days pass. That gap is your first project. It nearly always has a question behind it that your website doesn't answer yet.

## A template you can copy

Paste this into a spreadsheet, with one row per customer:

| Customer | First source | First page | Pages before sign-up | Days to sign-up | Days to pay | What nearly stopped them | Plan |
|---|---|---|---|---|---|---|---|
| A. | Google | /blog/holiday-pay | pricing ×2, /help/switching | 31 | 44 | Moving mid-year | $79 |
| B. | | | | | | | |

With ten rows filled in, sort by days to pay and read from top to bottom. Then ask three things: what do the fastest five have in common, which page shows up in more than half the rows, and what do the slowest have that the fastest don't?

## What to do with what you find

| If you see this | Try this |
|---|---|
| Many customers read the same help page before paying | Link to it from pricing, so nobody has to hunt for it |
| A long gap after the pricing page | Add the answer to the question people email you most |
| Quick sign-ups and slow payments | Look at the first day inside the product, since people may not reach the useful part |
| Most fast customers started on one kind of page | Make another page like it |
| People come back several times through a search for your name | Make sure your homepage gets returning visitors to sign-up in one click |

Change one thing at a time, then build the map again with the next ten customers. If you change five things, you won't know which one helped.

## Which tools help

You don't need anything special to begin. A spreadsheet, your database and your inbox will get you through the first ten.

After that, it's a question of which half of the journey you care about. To see what people do on your website and whether they pay, look at tools that keep a timeline for each visitor. PulseARR does this for companies that bill with Stripe: every customer has a page with their first source, the pages they read and their payments. To follow what people do inside your product, a product analytics tool such as PostHog, Mixpanel or Amplitude goes deeper, and it can draw paths for thousands of people at once. We compare both kinds in our [customer journey analytics guide](#best-customer-journey-analytics-tools).

## FAQs

### What are the stages of a SaaS customer journey?

Most maps use discovery, evaluation, sign-up, first success, and payment or renewal. Use fewer if your product is simple. The names matter less than having real behavior under each one.

### What is the difference between a customer journey and a funnel?

A funnel counts how many people pass fixed steps in a fixed order. A journey follows one person wherever they went, including the detours. Funnels show where people leave, and journeys often show why.

### How many customers do I need to make a journey map?

Ten is a good start. After about 20, you'll mostly see the same few patterns again. If you have two or three very different kinds of customers, map ten of each.

### How often should I update it?

Every six months, or after a big change such as new pricing. Journeys shift when your channels do, so a new source of traffic is a good reason to look again.

## Start with the last person who paid you

Open their record now, and write down as much of the path as you can find. Even with gaps, that one row is more useful than an empty template.

If you'd like to see how a full path looks with every visit in place, pick any customer in the [PulseARR live demo](https://app.pulsearr.com/demo) and scroll to their first page.
