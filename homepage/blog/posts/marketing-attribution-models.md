---
title: 7 Marketing Attribution Models Explained With Examples
description: See one customer run through 7 marketing attribution models, with the exact credit each channel gets, the math behind it and when each model helps.
publish: 2027-02-12T09:07:00-05:00
---

Meet Mara. She runs a small design studio, she's made up, and she just started paying $120 a month for a project tool. It took her three weeks and four visits to get there:

| Day | What Mara did | Channel |
|---|---|---|
| 0 | Clicked a link in a Reddit thread and read the homepage | Reddit |
| 7 | Searched "project tool for design studios" and read a guide | Google search |
| 14 | Opened the company's newsletter and clicked a case study | Newsletter |
| 21 | Typed in the address and paid | Direct |

Who should get credit for her $120? An attribution model is a rule that answers that question. There's no correct rule, only ones that suit different questions, and the easiest way to understand them is to put Mara through all seven.

## All seven at a glance

| Model | Reddit | Google search | Newsletter | Direct |
|---|---|---|---|---|
| 1. First touch | $120 | $0 | $0 | $0 |
| 2. Last touch | $0 | $0 | $0 | $120 |
| 3. Last non-direct touch | $0 | $0 | $120 | $0 |
| 4. Linear | $30 | $30 | $30 | $30 |
| 5. Time decay (7-day half-life) | $8 | $16 | $32 | $64 |
| 6. Position-based (40/20/40) | $48 | $12 | $12 | $48 |
| 7. Data-driven | Varies | Varies | Varies | Varies |

Every row that has numbers adds up to $120. Reddit gets anything from nothing to everything, and Mara's story never changed. Keep that in mind the next time somebody shows you an attribution report without naming the model.

The first three are **single-touch** models, because one visit takes it all. The others are **multi-touch**, because the credit is shared.

## 1. First touch

**The rule:** everything goes to the visit where the person discovered you.

Mara's $120 goes to Reddit. Without that thread, she may never have heard of the tool.

It's good for finding out what brings in new people, which is usually the most pressing question for a young company. It's also easy to explain and hard to argue with. Its weakness is that it ignores the guide and the newsletter, which kept her interested for two weeks.

## 2. Last touch

**The rule:** everything goes to the final visit before the sale.

Direct gets the $120. That's accurate about what Mara did on day 21, and not much help, since you can't buy more "people typing in our address".

Use it when people decide quickly, or when you're comparing things that happen right at the end, such as two versions of a reminder email. We go through both of these in more detail in [first-touch vs last-touch attribution](#first-touch-vs-last-touch-attribution).

## 3. Last non-direct touch

**The rule:** like last touch, except that direct visits are skipped.

Mara's last visit was direct, so the credit moves back one step, to the newsletter.

This is a sensible improvement on last touch. It gives the credit to something you did, which means you can do more of it. Google Analytics has this model, under the name "[paid and organic last click](https://support.google.com/analytics/answer/10596866)". Like its simpler cousin, it still hides whatever introduced the person in the first place.

## 4. Linear

**The rule:** every visit gets the same share.

Four visits share $120, so each gets $30.

It's fair in the way that splitting a restaurant bill equally is fair. Nobody is left out, and the person who had soup pays for someone else's steak. Choose it when you want to see which channels take part in sales at all. It won't tell you which one to invest in, because it refuses to have favorites.

## 5. Time decay

**The rule:** the closer a visit is to the sale, the more it gets. A common version halves the credit for every seven days you go back.

Here's the math for Mara. The direct visit on day 21 gets a weight of 1. The newsletter, a week earlier, gets ½. The Google search gets ¼, and Reddit gets ⅛. Those add up to 1.875. Divide $120 by 1.875 and one full weight is worth $64. So direct gets $64, the newsletter $32, Google $16 and Reddit $8.

It suits short, intense decisions where recent reminders really do matter, such as a launch week or a limited offer. For a slow purchase it has the same habit as last touch, which is to underpay whatever started the story.

## 6. Position-based

**The rule:** the first and last visits get 40% each, and everything in between shares the remaining 20%. It's sometimes called U-shaped.

Reddit and direct get $48 each. Google and the newsletter split the last $24, so $12 each.

Many marketers like this one because it values both discovery and closing. The 40/20/40 split is only a convention, though. Nobody measured it, and you could defend 30/40/30 just as well.

You may also meet a W-shaped version, which gives a big share to a third moment, usually when the person became a lead. That fits companies with a sales team, since there's a clear step in the middle.

## 7. Data-driven

**The rule:** there isn't a fixed one. Software studies buyers and non-buyers side by side, looks for the steps that set them apart, and gives those steps more of the credit.

For Mara alone, we can't fill in the row, and that's the point. It depends on everybody else. If people who read the newsletter buy much more often than people who don't, the newsletter would earn a larger share.

It's the most sophisticated choice and the hungriest. With a few dozen sales, there isn't enough to learn from, and the results may shift for reasons nobody can explain to you. Google Analytics offers one for free, so it's worth a look once you have the volume.

## The same models across three customers

One customer shows how the rules work. Several show why they matter. Let's add two more made-up people, each also paying $120:

- **Joon** found the tool through Google search, came back by typing in the address, and paid.
- **Pia** clicked a link in Reddit and paid on that same visit.

| Model | Reddit | Google search | Newsletter | Direct |
|---|---|---|---|---|
| First touch | $240 | $120 | $0 | $0 |
| Last touch | $120 | $0 | $0 | $240 |
| Last non-direct touch | $120 | $120 | $120 | $0 |
| Linear | $150 | $90 | $30 | $90 |
| Position-based | $168 | $72 | $12 | $108 |

(With two visits, position-based gives each half.)

First touch says to spend more time on Reddit. Last touch says your marketing barely matters. Last non-direct says all three channels are equal. Each is a fair reading of the same three people.

## Which one should you use?

Start from the decision you're about to make:

| You're trying to decide | Use |
|---|---|
| Where to find more new customers | First touch |
| Which final push works best | Last non-direct touch |
| Whether any channel takes part in nothing at all | Linear |
| How to judge a two-week campaign | Time decay |
| How to divide budget between discovery and closing | Position-based |
| How to steer large ad budgets across many channels | Data-driven |

If you have fewer than about 50 new customers a month, we'd choose first touch and stop there. Sharing a small number of sales between many visits mostly produces noise, and we explain why in [does a small SaaS need multi-touch attribution?](#multi-touch-attribution)

It also helps to change models rarely. Write down the one you use and the date you began, so nobody compares March under one rule with April under another.

Our own product, PulseARR, uses first touch only. It matches Stripe customers to their first visit and shows new MRR, the monthly recurring revenue they add, by channel. If you want to switch between several models in one report, you'd need a different tool, and our list of [marketing attribution software](#best-marketing-attribution-software) has a few that do it well.

## FAQs

### What is the most common attribution model?

Some form of last click is the one you'll meet most often in simple tools, because it's the easiest to record. Google Analytics offers both last click and a data-driven model.

### Which attribution models does Google Analytics 4 have?

Three: data-driven, paid and organic last click, and Google paid channels last click. First click, linear, time decay and position-based were [removed in November 2023](https://support.google.com/analytics/answer/10596866).

### Is there a best attribution model?

Not for everyone. The best one matches the decision you need to make, and it's one your whole team understands. A simple model people trust beats a clever one they ignore.

### Can I calculate these in a spreadsheet?

Yes. List each customer's visits in order, one row per visit, and add a column with the share for each model. It works well up to about 50 customers a month.

## Try it with one of your own customers

Pick someone who paid you recently, write down their visits the way we did for Mara, and work out the first four models. It takes ten minutes, and you'll never read an attribution report the same way again.

Need a path to practice on? The customers in our [live demo](https://app.pulsearr.com/demo) each have one, with dates and sources.
