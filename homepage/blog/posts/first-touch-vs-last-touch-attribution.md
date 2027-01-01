---
title: First-Touch vs Last-Touch Attribution: Which to Use
description: First-touch attribution shows what introduces people to you, and last-touch shows what closes them. See how the same 20 customers look under each one.
publish: 2027-01-23T11:34:00-05:00
---

**First-touch attribution** gives all the credit for a customer to the visit where they discovered you. **Last-touch attribution** gives it to the visit right before they paid. If you want to know how to find more new people, use first touch. If you want to know what gets interested people over the line, use last touch.

Most small SaaS teams are short on new people, which is why we'd start with first touch. It's also what PulseARR does, and PulseARR is our product, so you should know where we stand before reading on. First touch has real blind spots, and we'll go through those too.

## The same 20 customers, counted both ways

A made-up example shows the difference faster than any definition. A small invoicing app got 20 new customers last month, and each pays $30. Here's who gets credit under each rule:

| Channel | First touch | Last touch |
|---|---|---|
| Blog posts from Google | 8 | 2 |
| A podcast's show notes | 4 | 0 |
| Searches for the app's own name | 2 | 7 |
| Direct (typed in the address) | 3 | 8 |
| Reminder ads | 0 | 3 |
| Partner's website | 3 | 0 |
| **Total** | **20** | **20** |

Nobody did anything differently. These are the same people, and only the rule changed.

Now imagine you have $500 to cut. Going by last touch, you'd drop the podcast and the partner, because they brought nobody. Going by first touch, you'd drop the reminder ads. Those are opposite decisions, and you'd feel equally confident about either one.

Look closer and you can see what happened. The blog and the podcast introduced people. Those people thought about it for a week, remembered the name, and came back by typing it in or searching for it. Last touch rewards the way they came back.

## When first touch is the right choice

Go with first touch when:

- **You're trying to be discovered.** The question is "where do new customers come from?", and this answers exactly that.
- **You write content or do PR.** That kind of work starts relationships. It rarely closes them on the same day, so last touch will always make it look weak.
- **You have a small team.** "All credit goes to the first visit" fits in one sentence, and everyone reads the report the same way.

## When last touch is the right choice

Last touch suits you better when:

- **People buy on the first or second visit.** With a cheap product and a quick decision, both rules give almost the same answer, and last touch is easier to record.
- **You're improving the final step.** If you're comparing two offers in a reminder email, you care about what happened right after the click.
- **You run ads that appear late,** such as ads to people who have visited before. First touch gives those nothing, by design, so you need something else to judge them.

There's also a popular in-between: **last touch that ignores direct visits.** When someone's final visit was direct, the credit goes to the channel before it. Google Analytics offers this as its "[paid and organic last click](https://support.google.com/analytics/answer/10596866)" model. It doesn't offer first click any more. Google removed that one in November 2023, along with a few others, although you can still see where users first came from in its acquisition reports.

## What first touch misses

Since first touch is our own choice, here's what it costs you.

**It forgets everything that came after.** In the example above, reminder ads may have helped three people decide. First touch shows zero, and you'd need a separate test to learn whether those ads do anything.

**It's only as good as the first visit it saw.** If a person finds you on the train and signs up at their desk, the desk visit may look like a brand-new direct visitor, unless they sign in on both devices. Cleared cookies do the same. Safari also [limits cookies set by scripts](https://webkit.org/blog/8613/intelligent-tracking-prevention-2-1/) to seven days, so a slow decision there can lose its beginning.

**It can reward old work.** A customer who pays today may have found you ten months ago. First touch credits a channel you've since stopped using. That's fair, and it can still mislead you about what's working this month.

**It can't see what happens off your website.** A friend's recommendation at lunch shows up as direct or as a search for your name. Asking "[How did you hear about us?](#how-did-you-hear-about-us-survey)" is the best cure.

## What last touch misses

Last touch has one large problem, and it's easy to overlook because the numbers look so clean. It gives credit to whatever sits nearest to the payment, and what sits nearest is usually your own brand.

Direct visits, searches for your name and your login page all rise to the top. None of them can be bought or improved in the usual sense. So you end up with a report that says "people who already know us buy from us", which is true and not much help on a Monday morning.

It also tempts you to stop the things that fill the top. Cut the blog, and last touch won't complain for two or three months. By then it's hard to connect the slowdown with what caused it.

## A rule for deciding

Try answering these in order, and stop at the first yes:

1. **Do most customers buy within a day of finding you?** Either model works. Use whichever your tool already has.
2. **Are you deciding where to find new people?** Use first touch.
3. **Are you deciding what to say to people who already know you?** Use last touch, ignoring direct.
4. **Do you get 50 or more new customers a month, from several channels that overlap?** You may have outgrown both, and [multi-touch attribution](#multi-touch-attribution) starts to make sense.

If you said no to all of them, go with first touch and check again in six months.

Whichever you choose, stick with it for a while. Switching models changes every channel's numbers at once, and for a few weeks you won't know whether your marketing improved or your math did.

## Can you use both?

You can, and comparing them is useful once in a while. Put the two columns side by side like the table above and look at the gaps:

- **Much higher in first touch:** this channel introduces people. Judge it on new visitors and give it time.
- **Much higher in last touch:** this one catches people who were on their way. Be careful about spending more there, since more money may not bring more customers.
- **About the same in both:** it does the whole job alone, and it's often the safest place to put an extra dollar.

Once or twice a year is plenty. As a weekly report, two answers to one question mostly lead to arguments.

## FAQs

### Is first-touch or last-touch attribution better for SaaS?

First touch is usually the better start for a small SaaS, since it shows what brings in new people. Last touch is more helpful for short buying cycles and for judging the final step before someone pays.

### What model does Google Analytics 4 use?

GA4 offers data-driven attribution, which spreads credit based on patterns in your own data, and two kinds of last click. First click isn't available as an attribution model any more.

### Why does direct traffic get so much credit in last touch?

Because people who already know you tend to type in your address when they're ready to buy. Whatever introduced them happened earlier, and last touch doesn't look back.

### What model does PulseARR use?

First touch. Every customer is credited to the source of their first recorded visit, and you can open each customer to see the visits that came later. It doesn't have last-touch or multi-touch credit.

## Try it on five customers

Take your five newest customers and write down two things for each: how they first found you, and what they did right before paying. Ten minutes of that will show you how far apart the two models are for your business, and whether the choice matters much yet.

If you'd like some practice first, open any customer in the [PulseARR demo](https://app.pulsearr.com/demo). You'll see the first visit at one end of the path and the payment at the other.
