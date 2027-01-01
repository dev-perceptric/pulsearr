---
title: PostHog Review (2027): Is It Too Much for a Small SaaS?
description: A plain look at PostHog for a two-person SaaS team, covering what you'd really use, what you'd ignore, the cost and the setup work involved.
publish: 2027-01-28T15:18:00-05:00
---

Picture two founders. One writes the code, the other does everything else. They want to know why new users don't come back, and a friend says "get PostHog." They open the site and find analytics, recordings, flags, experiments, errors, logs, surveys, a data warehouse and an AI assistant. They close the tab.

If that's you, here's our short answer. PostHog isn't too much for a small SaaS, provided a developer is on the team and you agree to use about a quarter of it. If nobody writes code, or if your main question is about marketing, something smaller will make you happier.

You should know where this comes from. We make PulseARR, an analytics tool for SaaS companies that competes with a slice of PostHog. This review is based on PostHog's website, documentation and public pricing. We haven't run it on our own site, so we'll tell you what it offers and what it asks of you, and leave out opinions about how it feels day to day. Prices and features were checked on January 1, 2027.

## What PostHog is

PostHog started as open source product analytics, which means charts about what people do inside your app. It has grown into a full set of tools for the people who build a product. They share the same data, so you can go from a drop in a chart to the recordings of the people who dropped out.

![PostHog's product analytics page](images/posthog-product-analytics.webp)

Everything runs on events. An event is one action by one person, such as "created a project." The script also picks up page views and clicks without extra code, so you'll have something to look at on the first day.

## What a two-person team would use

We went through the product list and asked one question of each: would two people open this in a normal week?

| Product | In a normal week? | Why |
|---|---|---|
| Product analytics | Yes | Funnels and retention are the reason you came |
| Session replay | Yes | Five recordings can explain a chart |
| Web analytics | Yes | Free with your events, good for basic traffic |
| Feature flags | Often | Lets you release to a few people first |
| Error tracking | Often | Handy if you don't already have a tool for it |
| Surveys | Sometimes | One question after cancelling teaches a lot |
| Experiments | Rarely | You need plenty of users for a clear result |
| Data warehouse and SQL | Rarely | Powerful, and you need to write the questions |
| Logs and AI monitoring | Depends | Skip them unless that's your product |

So about three products every week and two more that earn their place. The rest can stay switched off until you have a reason.

Experiments deserve an extra word, since people get excited about them. Say 400 people a month reach your sign-up page and 10% sign up. A test splits that into two groups of 200, with about 20 sign-ups each. A swing of 4 or 5 sign-ups could easily be luck. At that size, talking to five users will teach you more than a test would.

## What PostHog does well

**The free allowance is big.** You get 1 million events, 5,000 web recordings and 1 million flag requests each month with no card. A product with 1,500 active users at 50 events each would use 75,000, so there's a lot of room.

**The pieces know about each other.** You can build a funnel, click the step where people left, and watch what happened. With separate tools, you'd be matching user IDs by hand.

**It treats developers as adults.** You can write SQL, read the source code and use the API. There's also a server for MCP, a standard that lets AI assistants such as Claude read your data and answer questions about it.

**Ad blockers have an official answer.** PostHog documents a [reverse proxy](https://posthog.com/docs/advanced/proxy), which sends events through your own domain. It's free in the cloud version, and PostHog says it typically brings in 10% to 30% more events. For an audience of developers, that matters a lot.

**You can control spending.** Each product can have its own monthly limit.

## Where it may let you down

**Someone has to design the tracking.** Autocapture gives you clicks. It doesn't know that "invited a teammate" is the moment people get hooked. You'll need to choose those events, name them well and add them in code. For a developer that's an afternoon, and for anyone else it's a wall.

**The menu is long.** There's a lot to learn, and new products arrive often. That's exciting if you enjoy tools and tiring if you don't.

**Revenue takes work.** PostHog can [connect Stripe](https://posthog.com/docs/revenue-analytics/payment-platforms) and work out figures such as monthly recurring revenue. To tie a payment to a person, you add PostHog's ID to your Stripe customers in code. The ready-made revenue dashboard has been [removed](https://posthog.com/docs/revenue-analytics), so you build the charts yourself from the data it prepares.

**Limits delete data.** If you reach a limit on the free plan, later events aren't saved. An unexpected week of traffic could leave a hole right where you'd want to look.

**Support is by community on the free plan.** Email support comes with pay-as-you-go.

## What it costs

The base price is $0 on both plans. After the free million, an anonymous event costs $0.00005 and an event from an identified person costs $0.000248, with both falling as you grow. Recordings start at $0.005 each after 5,000.

Most two-person teams stay free, and recordings are usually the first thing to go over. We did the full sums in [PostHog pricing](#posthog-pricing), including one setting that took a made-up company from $109.50 to zero. You can also see every tier on [PostHog's pricing page](https://posthog.com/pricing).

## A setup plan that won't eat your week

If you decide to go ahead, this is how we'd keep it small:

1. **Day 1.** Install the script, set a spending limit on each product and turn on recordings for the sign-up flow only.
2. **Day 2.** Write down the five actions that matter. For a project tool: signed up, created a project, added a task, invited someone, started paying.
3. **Day 3.** Add those five events in code and identify people when they sign in.
4. **Week 2.** Build one funnel with those five steps, and one retention chart.
5. **Every Friday.** Look at the funnel, find the worst step, and watch five recordings of people who stopped there.

Five events may sound thin. It's enough to find your biggest problem, and you can always add a sixth. Removing forty that nobody remembers naming is much harder.

## Who should choose something else

- **Nobody on the team codes.** Look at [Mixpanel](#mixpanel-review), which puts more care into reports that non-developers can build.
- **You only need website numbers.** A light tool such as Plausible or Fathom shows visitors and sources on one page.
- **You want to know which channels bring paying customers.** That's the question we built PulseARR for. It connects to Stripe and shows new recurring revenue beside each source. It doesn't record sessions or build funnels. [PulseARR vs PostHog](#pulsearr-vs-posthog) shows where each one stops.

Plenty of teams use two: one tool for the app and a simpler one for marketing. At small sizes, both can cost very little.

![PulseARR's channels page, with new revenue beside each source](images/pulsearr-channels.webp)

## Our verdict

PostHog is an excellent choice for a small SaaS with a developer who'll spend a few days on it and then show up every week. The price is fair, the free plan is real, and you won't outgrow it soon.

It becomes too much when nobody owns it. A tool with fifteen products and no one in charge turns into a page of charts that people stop opening. So before you sign up, pick the person. If you can't name them, choose something smaller for now.

## FAQs

### Is PostHog good for beginners?

It's good for beginners who can code. The setup guides are detailed and a command can install it for many frameworks. If you've never added a tracking event before, expect to need help with everything past page views.

### Is PostHog open source?

Most of the code is open source under the MIT license, and you can host it yourself for free. The company doesn't officially support that version and points most people to the cloud.

### What's the biggest downside of PostHog?

For a small team, it's the time it asks for. The charts are only as good as the events you choose, and somebody has to keep them tidy.

### Does PostHog replace Google Analytics?

It can for many startups, since it covers visitors, sources and campaigns too. Google Analytics is still stronger if you run a lot of Google Ads. We compare them in [PostHog vs Google Analytics](#posthog-vs-google-analytics).

### Does PostHog use cookies?

By default it stores an ID in a first-party cookie and in the browser's storage. It also has a cookieless mode. Whether you need a banner depends on your setup and where your visitors live, so check with a lawyer.

If you're still on the fence, try the five-event plan on the free tier for two weeks. By the second Friday you'll know if someone on your team enjoys opening it. And if the question you keep coming back to is "where do our customers come from?", [our live demo](https://app.pulsearr.com/demo) answers that one without an account.
