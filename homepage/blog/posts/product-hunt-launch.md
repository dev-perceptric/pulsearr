---
title: How to Measure a Product Hunt Launch by Paying Customers
description: Know what your launch was worth beyond upvotes. Here are the numbers to write down on day 1, day 30 and day 90, with a worksheet you can copy.
publish: 2027-01-22T15:56:00-05:00
---

It's 11 pm Pacific time, your launch ends in an hour, and you're refreshing the page. You're in fourth place. Whether you finish third or fifth feels like the most important thing in the world.

By March you won't remember the rank. You'll care about whether any of those people are still paying you. That number exists, and you can only get it if you set up two or three things before launch day, so let's do that now.

We make PulseARR, an analytics tool for companies who sell subscriptions through Stripe, so tracking paying customers is what we think about all day. The worksheet further down works in any spreadsheet.

## Why upvotes and sign-ups mislead you

The Product Hunt crowd is friendly and curious. Plenty of them make products of their own, and they enjoy trying new ones. So you'll get sign-ups from people who wanted a look and never planned to pay. There's nothing wrong with that, and it does mean the first-day numbers run high.

Here's a real example with both sides. Plausible, the analytics company, [published the results of its 2020 launch](https://plausible.io/blog/product-hunt-launch). In the first 24 hours it had 1,490 visitors and 22 trials. Over the whole month, this is how its sources compared:

| Source | Visitors | Trials | Share who started a trial |
|---|---|---|---|
| Google search | 2,215 | 78 | 3.52% |
| Product Hunt | 2,399 | 33 | 1.38% |
| Twitter | 2,059 | 20 | 0.97% |
| Indie Hackers | 2,390 | 18 | 0.75% |

Product Hunt sent the most visitors in that table. Google sent people who were more than twice as likely to start a trial. Both facts are worth knowing, and the first one alone would have told a rosier story.

## Before the launch: three small jobs

### 1. Decide what a good launch means

Product Hunt's own guide suggests [choosing your goal first](https://help.producthunt.com/en/articles/17734355-3-set-your-goals-and-pick-your-launch-date), since a launch can be for users, for feedback, for investors or for hiring. Write yours down with a number. "Ten paying customers by day 90" is a goal. "Get the word out" will feel like a success no matter what happens.

If feedback is your real aim, that's a lovely reason to launch. Judge it by conversations, and don't feel bad about the sales.

### 2. Check how your link will appear

Visitors from Product Hunt usually arrive with a referrer, which is the address of the website they came from. Your analytics will list it as `producthunt.com`. Product Hunt has also been seen adding `?ref=producthunt` to outgoing links, although we couldn't find that in its current documentation. So on launch morning, click your own "Visit" link and look at the address bar. Now you know exactly what to search for.

For links you write yourself, such as the one in your first comment, you can add your own tag:

```
https://yoursite.com/?utm_source=producthunt&utm_medium=referral&utm_campaign=launch-2027
```

Product Hunt asks makers [not to use link shorteners](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page), so paste the long version. The same page reminds you that asking for upvotes is against the rules.

Your launch email and your posts need different tags. Give them the same campaign, `launch-2027`, with their own source, such as `newsletter` or `linkedin`. Then you can see the launch as one thing and still tell apart what Product Hunt sent and what your own list did.

### 3. Connect visits to payments

A tag tells you where a visitor came from. To learn who paid, the source has to travel with that person to checkout. You have three choices:

- Save the source on the user's account when they sign up. Our guide to [tracking your sign-up source](#track-signup-source) has the code.
- Give Product Hunt its own discount code, and count how many times it's used in Stripe. It's quick, and it misses everyone who forgets the code.
- Use a tool that matches customers to first visits. That's what PulseARR does, and Product Hunt gets its own row without any tags.

Whichever you pick, sign up once yourself as a test. It's no fun discovering on day 30 that the source was empty all along.

## Day 1: write down the crowd

A launch goes live at 12:01 am Pacific time and [runs until midnight](https://help.producthunt.com/en/articles/17734355-3-set-your-goals-and-pick-your-launch-date). The next morning, note these five numbers before they blur into the week after:

- Visitors from Product Hunt
- Sign-ups from Product Hunt
- Comments and messages worth a reply
- Your usual daily visitors, for comparison
- Hours you and your team spent getting ready

The last one surprises people. Two people working for a week is about 80 hours, and that's the real price of a free launch.

Resist working out a conversion rate to paying customers today. Trials haven't ended, and most people haven't looked around properly yet.

## Day 30: count the customers

By now your trials have run out, and you've got the first useful answer.

- New paying customers who first came from Product Hunt
- New MRR from them. MRR is monthly recurring revenue, so a $240 yearly plan counts as $20
- People still arriving from Product Hunt each day

Keep an eye on that last one. Product Hunt says people [find launches for days afterward](https://help.producthunt.com/en/articles/17734397-6-what-to-do-during-and-after-your-launch), and your page stays up. A small daily trickle for a year can add up to more than the big day.

If you gave launch visitors a discount, use the price they really pay. And if it's a discount for three months, note the month it ends, because that's when you'll find out who stays.

## Day 90: see who stayed

Now answer two questions. How many of those customers are still paying? And how does that compare with everyone else who joined in the same month?

The comparison is what makes this fair. If 70% of your Product Hunt customers stayed and 72% of the rest did, the launch brought ordinary, healthy customers. If it's 40% against 72%, you got a wave of people who were trying things out.

### The worksheet, filled in with made-up numbers

| | Day 1 | Day 30 | Day 90 |
|---|---|---|---|
| Visitors from Product Hunt | 1,900 | 2,600 | 3,000 |
| Sign-ups | 110 | 150 | 168 |
| Customers so far | 2 | 12 | 15 |
| Still paying | 2 | 11 | 10 |
| MRR from those still paying | $58 | $319 | $290 |
| Hours spent | 80 | 84 | 84 |

At $29 a month each, those 10 customers bring in $290 a month. If they stay another year, that's $3,480. Divide it by 84 hours and the launch earned about $41 an hour. You might be thrilled with that, or you might have earned more by writing three good articles in the same time. Either way, you can compare it with something now.

Notice how the middle column tells a different story from the last. On day 30 you'd have said 12 customers. By day 90, 15 people had paid and 5 of those had already left.

## Would you launch again?

Many products come back with a big new version. Product Hunt decides what counts as new enough, so it's worth checking its current rules first. Here's a simple way to decide whether you'd want to:

| Day 90 result | What we'd do |
|---|---|
| Customers stayed, and the hourly value beats your other work | Plan another launch for your next big release |
| Few customers, and lots of useful comments | Launch again when you need feedback, with less preparation |
| Many customers who left quickly | Fix what they stumbled on first, then launch |
| Few of everything | Thank everyone who came, and put the hours into another channel |

For the third row, our piece on [churn by channel](#churn-by-acquisition-channel) helps you tell whether the crowd or the product was the reason.

## FAQs

### How many visitors does a Product Hunt launch bring?

It depends on your rank, the day and the product, and we don't have a figure we'd trust for everyone. In the Plausible example above, it was about 1,500 in a day and 2,399 by the end of the month. A quieter launch may bring a few dozen.

### Which day is best for a launch?

Product Hunt says weekdays bring more traffic and more competition, and weekends bring less of both. If paying customers are your goal, a day when you can answer comments for 24 hours matters more than the day's name.

### Why do some launch visitors show as direct?

Some hear about you on Product Hunt, then type your name or open a link someone shared in a chat. Those visits lose their source. If direct traffic doubles on launch day and falls back two days later, most of the extra came from your launch.

### Do upvotes lead to customers?

They help you get seen, since a higher spot brings more visitors. After that, your page has to do the work. Plenty of products have finished high and sold little, and the reverse happens as well.

## Put day 90 in your calendar now

You'll be busy after the launch, and day 90 is the number most people never go back for. Add the reminder today, with a link to your worksheet. If you'd rather have it kept for you, Product Hunt is one of the sources in the [PulseARR demo](https://app.pulsearr.com/demo), and the "Who stays" view there shows what your day 90 could look like. Good luck with the big day. We hope you get some sleep.
