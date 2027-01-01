---
title: How to Track Sales From X (Twitter) Posts
description: X shows likes and link clicks, and your billing shows sales. Learn how to connect the two, and what you can and can't say about one single post.
publish: 2027-02-02T09:31:00-05:00
---

Which of your posts made you money? X can tell you which one got the most likes, and your payment tool can tell you who paid. Neither of them knows about the other, so the answer sits in a gap between two tabs.

You can close most of that gap with a tag on your links and one small change to your sign-up. You can't close all of it, and it's better to know where the edges are before you draw a conclusion from a single post. This guide covers both.

We make PulseARR, a tool that shows which channels bring subscribers who pay through Stripe. X is one of the channels it reports on, so we've had plenty of time to think about where this works and where it doesn't.

## Three numbers, three places

Twitter analytics for business means putting these side by side:

| Question | Where the answer is |
|---|---|
| How many people saw it, liked it, and clicked the link? | The analytics inside X |
| How many arrived on your site, and what did they do? | Your website analytics |
| Who paid, how much, and are they still paying? | Stripe, or whichever payment tool you use |

Each step down the list has fewer people in it. That's normal. Here's a made-up post to show the shape: 40,000 views, 300 link clicks, 220 visitors, 6 sign-ups, 1 customer at $29 a month. From the top it's a hit. From the bottom it's one customer, which may still be a fine result for ten minutes' work.

Don't worry that clicks and visitors differ. Some people tap and go back before your page loads, and some block analytics scripts.

## Does X pass along where visitors came from?

Mostly yes, for public posts. In [a test published in December 2026](https://sparktoro.com/blog/dark-traffic-study-2026-google-analytics-missed-the-source-of-1-in-5-visits/), SparkToro sent volunteers through links on 22 platforms. Google Analytics recognized X in all 112 visits that came from a public post, which makes X one of the better behaved.

Direct messages were a different story. Of 12 visits from links in X messages, only 2 were credited to X. It's a small sample, and the lesson is still a good one: a link you send privately needs a tag.

In your reports, X may appear as `t.co`. That's the short address X wraps around links. `x.com` and `twitter.com` are the same source too, so add the three together if your tool lists them apart.

## Tag the links you share

Without tags, every visitor from X looks alike. With a tag, you can tell one post from another. Add three pieces to your link:

```
https://yoursite.com/?utm_source=x&utm_medium=social&utm_campaign=jan-pricing-thread
```

People won't be bothered by the long address, since X shortens what's displayed.

Tagging every single post gets tiring, and you'd end up with a hundred campaigns with two visitors each. We find groups more useful:

| Group | Tag for `utm_campaign` | What it tells you |
|---|---|---|
| The link in your profile | `x-profile` | How many people read you, then went looking |
| Big threads and launches | Its own name, such as `jan-pricing-thread` | Whether that one effort paid off |
| Everyday posts of one kind | `build-in-public`, `tips`, `customer-stories` | Which sort of post brings buyers |
| Private messages | `x-dm` | Visits that would otherwise be lost |

Keep the source the same everywhere. If half your links say `x` and the other half say `twitter`, your report splits in two. PulseARR treats both as X, and many tools don't.

The profile link deserves special attention. Lots of people see a post, tap your name, read your bio and click there. Those visits won't carry the post's tag, because they never clicked the post.

## Connect the visit to the sale

Tags tell you which post brought a visitor. You still need to know which visitors paid. Here are two ways to do that.

**Save it at sign-up.** Keep the first `utm_campaign` you see for each visitor, and store it on their account when they register. Later, look up which campaign your paying customers came from. You can do this with [about thirty lines of code](#track-signup-source).

**Use a tool that reads your billing.** With PulseARR, the first visit is joined to the Stripe customer, so "X" has a row with visitors, new customers and new MRR. MRR is monthly recurring revenue, or what your subscriptions bring in each month. Group the table by Campaign to see `jan-pricing-thread` next to `x-profile`.

In our demo's sample data, X sends 2,082 visitors, 6 customers and $294 of new MRR. Google sends 3,925 visitors, 14 customers and $1,036. So X brings more than half as many visitors as Google does and less than a third of the money. Patterns like that are why we'd look past the visitor count.

DataFast is worth a look as well if X is your main channel. Its Growth plan has a feature for connecting visits to particular posts, which ours doesn't have, and we've put the two side by side in [PulseARR vs DataFast](#pulsearr-vs-datafast).

## What you can and can't say about one post

Here's where it's easy to get carried away. You post on Tuesday, and three people subscribe on Wednesday. Was it the post?

**You can say:** "Three customers' first visit came through the link in this post." That's what a tag proves.

**You can't say:** "This post is the reason they bought." They may have followed you for a year. The post may have been the nudge at the end of a long path.

**You can't say:** "This post brought only three." Some readers searched your name on Google afterward. Others opened your site on a laptop while the post was on their phone. Both count as another source.

**You probably shouldn't say:** "Post A works better than post B," when it's three customers against one. With numbers that small, luck is doing most of the talking.

So treat a single post as a story, and a group of posts as evidence. Once `customer-stories` has brought 12 customers and `memes` has brought 1, from a similar number of posts, you've learned something you can act on.

### A test for the posts with no link

Many of the best posts have no link at all, because people share ideas more than adverts. You can still look for their effect:

1. Work out your usual day: the average of direct visits, and of searches for your name in Google Search Console, over the last four weeks.
2. Post, and note the time.
3. Compare the next two days with your usual day.

Say you usually get 60 direct visits a day, and after the post you get 140 and 95. That's 115 extra visits across two days that probably came from X without saying so. "Probably" is the right word here, so check that no newsletter or podcast went out on the same days.

## A simple monthly review

Once a month, fill in four lines. Ours might look like this, with invented figures:

| Campaign | Posts | Visitors | New customers | New MRR |
|---|---|---|---|---|
| customer-stories | 6 | 410 | 4 | $116 |
| tips | 14 | 890 | 2 | $58 |
| x-profile | always on | 350 | 5 | $145 |
| launch thread | 1 | 1,300 | 1 | $29 |

Then ask what you'd do more of. In this table, the fewer-but-better customer stories beat the tips at less than half the number of posts. And the profile link did best of all, so spending an hour on a clearer bio might beat spending it on another thread.

If X brings you very few customers and you enjoy it, that's a good enough reason to stay. Community, feedback and friends don't show up in Stripe. Just be clear with yourself about which of those you're there for.

## FAQs

### Can X's own analytics show sales?

For ads, X has conversion tracking that you can set up on your website. For normal posts, its numbers stop at views, engagement and link clicks. You'll need your own website and billing data to get as far as sales.

### Should I use a link shortener on X?

There's little point, since X already shortens what people see. A second shortener adds an extra hop, and readers can't tell where it goes. If you want the click counts that shorteners offer, our roundup of [link tracking software](#best-link-tracking-software) lists some good ones.

### How do I track X ads separately from my posts?

Give ads `utm_medium=paid` and posts `utm_medium=social`. Without that, both can end up in the same row, and your free posts will look as if they cost money, or the other way around.

### How long should I wait before judging a post?

Give it at least 30 days for sign-ups, and the length of your free trial plus 30 days for paying customers. Likes arrive in hours and payments take their time.

## Start with the link in your bio

If you only do one thing today, tag your profile link. It takes a minute, it never needs changing, and it may turn out to be your best performer. After a few weeks, compare it with the posts you worked hardest on. And if you'd like to see what X looks like next to your other channels with the money included, our [demo channels page](https://app.pulsearr.com/demo/channels) is open to everyone. See you on the timeline.
