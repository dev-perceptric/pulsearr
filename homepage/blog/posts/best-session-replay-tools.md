---
title: 8 Best Session Replay Tools in 2027
description: Compare 8 session replay tools for product teams, developers and marketers, with real prices, recording limits and advice on protecting privacy.
publish: 2027-01-08T18:17:00-05:00
---

After you've read this, you'll know which session replay tool suits your team, how many recordings you'd get for your money, and how to use them without prying.

The appeal is easy to understand. A customer writes, "The checkout doesn't work." You try it and it works fine. With a replay, you can watch their visit and see that the button was hidden behind their phone's keyboard. What could have been a week of emails turns into a ten-minute fix.

What's harder is telling the tools apart. Some are made for marketers who want to improve a page. Some are made for developers hunting a bug, and they show things most of us would rather not look at. Prices are tricky too, because "25,000 sessions" can mean 25,000 recordings with one company and about 1,250 with another. We'll do that math together below.

Two notes on this list. PulseARR is our own product. It isn't on this list because it doesn't record sessions, and take our one mention of it with a grain of salt. Prices and features come from each company's own website, checked on December 29, 2026.

You may also notice that Smartlook is missing. It [stopped selling new plans in May 2026](https://www.smartlook.com/pricing/) and closes for good on September 30, 2027, so we'd steer you toward something that will still be here.

## What is session replay?

Session replay shows you a visit to your website or app as if it were a video. You can see the mouse move, the page scroll, and the moment someone gives up.

It usually isn't a real video, though. The tool saves the page and each change to it, then rebuilds the visit when you press play. Working this way keeps the files small. It also means private text can be hidden before it's ever sent, which matters a lot, as we'll see.

People use replays for three main jobs, and the job decides which tool fits:

| Job | What you need beside the recording | Tools to look at |
|---|---|---|
| Improving a page | Heatmaps, signs of frustration | Clarity, Mouseflow, Contentsquare |
| Understanding a product | Funnels, events, filters by user | PostHog, Fullstory |
| Fixing a bug | Errors, network requests, console logs | LogRocket, Sentry, OpenReplay |

(Console logs are the notes a browser keeps about what went wrong on a page. Developers love them.)

## How many recordings will you really get?

Look for the word "sampling" before you compare prices. It means the tool records only some of your visits. That isn't a trick, and a sample is often plenty for spotting patterns. It does matter when you're looking for one customer's visit, because there's a good chance it wasn't saved.

Say your website gets 25,000 sessions a month. Here's what several tools would give you, using the prices and limits on their websites:

| Tool | Plan | Recordings you'd get | A month |
|---|---|---|---|
| Microsoft Clarity | Free | No sampling, by its own description | $0 |
| Contentsquare | Free | About 1,250, as it captures 5% | $0 |
| PostHog | Pay-as-you-go | 25,000 | $85 |
| Mouseflow | Advanced | 25,000 | $149, or $109 billed yearly |
| LogRocket | Core | 25,000 | $176, billed yearly |

PostHog's figure works like this: the first 5,000 are free, the next 10,000 cost half a cent each, and the last 10,000 cost 0.35 cents each.

You probably don't need all 25,000, by the way. Nobody has time to watch them. Many teams record every visit where something breaks and a small share of the rest, which keeps the bill down and the interesting ones in reach.

## 8 best session replay tools in 2027

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Microsoft Clarity | Free recordings for any website | Everything is free | No paid plan |
| PostHog | Product teams with developers | 5,000 recordings a month | Pay for what you use |
| LogRocket | Seeing the bug behind the complaint | 1,000 sessions a month | $83 a month, billed yearly |
| Fullstory | Larger teams studying customer journeys | 30,000 sessions a month | Custom |
| Sentry | Replays attached to error reports | 50 replays a month | $29 a month |
| OpenReplay | Keeping recordings on your own server | Free if you host it yourself | $199 a month |
| Mouseflow | Marketers improving a sign-up page | 500 sessions a month | $39 a month |
| Contentsquare (Hotjar) | Replays with surveys and heatmaps | 5% of sessions, up to 10,000 | $49 a month |

### 1. Microsoft Clarity

**Best for:** Free recordings for any website
**Pricing:** Free
**Website:** [clarity.microsoft.com](https://clarity.microsoft.com/)

![Clarity's homepage, with its dashboard and AI session insights](images/clarity.webp)

It's hard to argue with free, and Clarity is generous about it. There are no traffic limits, and you can add as many websites and teammates as you like.

The filters are what make it useful day to day. You can ask for visits with rage clicks, which is when someone clicks fast out of annoyance, or for visits from one campaign. That beats pressing play at random.

Here are Clarity's main features, all of them free:

- Session recordings with more than 40 filters
- Rage click and dead click reports
- AI summaries, so you can skim a visit before watching it
- Heatmaps and funnels
- A Google Analytics connection

A few things to weigh up:

- Recordings are generally kept for 30 days.
- Microsoft uses the data to improve its own products, so read the privacy page with your team.
- It can't show content inside embedded frames from other websites, which includes some payment forms.
- Developers will miss the deep technical detail that LogRocket and Sentry have.

Overall, it's where we'd send most website owners first.

#### Microsoft Clarity pricing

There's nothing to pay. See [Clarity's pricing page](https://clarity.microsoft.com/pricing).

### 2. PostHog

**Best for:** Product teams with developers
**Pricing:** 5,000 recordings free each month, then half a cent each
**Website:** [posthog.com](https://posthog.com/)

![PostHog's session replay page](images/posthog-replay.webp)

In PostHog, replays live right next to your product data. If a chart shows that 60 people dropped out of your onboarding, you can click through and watch some of them do it.

Pricing is refreshingly clear for this market. You pay per recording, the price falls as you grow, and you can set a spending limit.

Here are PostHog's main features:

- 5,000 web and 2,500 mobile recordings a month (Free)
- A timeline of clicks, errors and page views beside each replay (Free)
- Console logs and network requests (Free)
- Rules for what gets recorded, such as skipping very short visits
- AI that finds and sums up recordings for you

A few things to weigh up:

- Free recordings are kept for 1 month, and paid ones for 3 months.
- The product has a lot going on. If you only want to watch visits to a landing page, it's more than you need.
- You'll get the most from it once a developer has set up events.

Overall, PostHog is excellent value if replays are one of several things your product team needs.

#### PostHog pricing

- **Free:** 5,000 web recordings a month
- **Pay-as-you-go:** the same allowance, then $0.005 a recording, with lower prices at higher volumes

See [PostHog's session replay pricing](https://posthog.com/docs/session-replay/pricing).

### 3. LogRocket

**Best for:** Seeing the bug behind the complaint
**Pricing:** Free plan available, paid from $83 a month, billed yearly
**Website:** [logrocket.com](https://logrocket.com/)

![LogRocket's issues, analytics and replays, as shown on its homepage](images/logrocket.webp)

LogRocket puts the replay and the technical story side by side. You watch the customer click "Pay," and next to it you see the request that failed. Support can send that link to a developer, and nobody has to ask the customer for a screenshot.

It has added an AI called Galileo that goes through sessions and points out the problems affecting the most people.

Here are LogRocket's main features:

- Session replay with errors, network activity and logs (Core)
- Funnels, paths and heatmaps (Core)
- Alerts and performance monitoring (Core)
- AI session summaries and issue detection (Pro)
- The option to host it yourself (Enterprise)

A few things to weigh up:

- The free plan has 1,000 sessions a month, so think of it as a long trial.
- Adding the AI is a real jump. For 10,000 sessions, Core is $83 a month and Pro is $292.
- Above 100,000 sessions a month, Pro is the plan you'd need.

Overall, LogRocket is a great help for software teams whose support inbox is full of "it doesn't work."

#### LogRocket pricing

- **Free:** 1,000 sessions a month
- **Core:** $83 a month for 10,000 sessions, or $176 for 25,000
- **Pro:** $292 a month for 10,000 sessions, or $407 for 25,000
- **Enterprise:** custom

These are for yearly billing. See [LogRocket's pricing](https://logrocket.com/pricing).

### 4. Fullstory

**Best for:** Larger teams studying customer journeys
**Pricing:** Free plan available, paid plans are custom
**Website:** [fullstory.com](https://www.fullstory.com/)

![Fullstory's session replay page, with an AI summary of a visit](images/fullstory.webp)

Fullstory records what happens on your site without asking you to plan it first. So if you think of a question in March, you can often answer it with visits from February.

That's a comfort for bigger teams, where the person with the question is rarely the person who set up the tracking.

Here are Fullstory's main features:

- Session replay and heatmaps (Business)
- Funnels, segments and signals for frustration (Business)
- Journey maps and retention reports (Advanced)
- Written summaries by its AI, StoryAI (Advanced)
- Mobile app recording (paid add-on)

A few things to weigh up:

- There are no public prices for the three paid plans.
- It's made for companies with several teams using it, so a small site may find it heavy.

The free plan surprised us in a good way. It includes 30,000 sessions a month and keeps analytics for 12 months, which is plenty to learn whether you like it.

Overall, Fullstory suits established companies, and curious smaller teams can start on the free plan.

#### Fullstory pricing

- **Fullstory Free:** 30,000 sessions a month
- **Business, Advanced and Enterprise:** ask for a quote

See [Fullstory's plans](https://www.fullstory.com/plans/).

### 5. Sentry

**Best for:** Replays attached to error reports
**Pricing:** Free plan available, paid from $29 a month
**Website:** [sentry.io](https://sentry.io/)

![Sentry's session replay page, with a failed checkout in the summary](images/sentry.webp)

Lots of developers already use Sentry to hear about errors in their code. If yours do, you may have session replay without knowing it.

It comes at replay from the other direction. You start with an error, open it, and watch the moments that led up to it. A common setup records every visit with an error and a tenth of the others.

Here are Sentry's main features:

- 50 replays and 5,000 errors a month (Developer, free)
- Text and images hidden by default before anything is sent (every plan)
- Console, network activity and an AI summary beside each replay
- Unlimited users and extra replays, paid by use (Team)
- 90 days of insights and unlimited dashboards (Business)

A few things to weigh up:

- Only 50 replays are included, even on paid plans. Extra ones start at $0.00375 each.
- It's a developer's tool. A marketer would be happier with Clarity or Mouseflow.

Overall, if Sentry is already in your code, try its replay before you add another script.

#### Sentry pricing

- **Developer:** free for one user
- **Team:** $29 a month, or $26 billed yearly
- **Business:** $89 a month, or $80 billed yearly

See [Sentry's pricing](https://sentry.io/pricing/).

### 6. OpenReplay

**Best for:** Keeping recordings on your own server
**Pricing:** Free to host yourself, or from $199 a month managed
**Website:** [openreplay.com](https://openreplay.com/)

![OpenReplay, as shown on its homepage](images/openreplay.webp)

Some teams can't send recordings of their customers to another company. Banks and health services are good examples. OpenReplay lets you run the whole thing yourself, for free.

It also has a feature support teams will enjoy: with co-browsing, you can join a customer's visit live, see what they see, and guide them through.

Here are OpenReplay's main features:

- Session replay with errors, network activity and performance
- Funnels, journeys and heatmaps
- Co-browsing with remote control and video calls
- No limits on users, recordings or how long you keep them (Dedicated)
- A choice of 50 regions for your data (Dedicated)

A few things to weigh up:

- Hosting it yourself takes someone who's comfortable with servers, and the server has its own cost.
- The managed plan starts at $199 a month, so it makes more sense with steady traffic.
- There's also a pay-by-use option called Serverless. We couldn't confirm its price, so check that with them.

Overall, OpenReplay is the one to pick when "where is this stored?" is the first question your company asks.

#### OpenReplay pricing

- **Open-Source:** free on your own server
- **Dedicated:** from $199 a month, billed by the hour
- **Enterprise:** custom

See [OpenReplay's pricing](https://openreplay.com/pricing.html).

### 7. Mouseflow

**Best for:** Marketers improving a sign-up page
**Pricing:** Free plan available, paid from $39 a month
**Website:** [mouseflow.com](https://mouseflow.com/)

![The session replay section of Mouseflow's homepage](images/mouseflow-replay.webp)

Mouseflow is friendly to people who don't write code. It records visits, marks the ones where somebody struggled, and lets you filter by campaign or device.

Even the free plan has replays, heatmaps and one funnel, so you can follow a single sign-up flow from start to finish.

Here are Mouseflow's main features:

- Session replay with signs of frustration marked for you (Free)
- One funnel, linked to its recordings (Free)
- An AI assistant that answers questions about your sessions (Essential)
- Surveys, tied to the visit behind each answer (Advanced)
- Form reports, field by field (Premium)

A few things to weigh up:

- Free recordings are kept for 1 month, and Essential keeps them for 3.
- When your sessions run out, recording stops until the next month.
- Form reports, which would be so handy for a sign-up page, need Premium at $399 a month.

Overall, it's a pleasant step up from Clarity when you want longer history and more help spotting frustration.

#### Mouseflow pricing

- **Free:** 500 sessions a month
- **Essential:** $39 a month for 5,000 sessions, or $25 billed yearly
- **Advanced:** $149 a month for 25,000 sessions, or $109 billed yearly
- **Premium:** $399 a month for 100,000 sessions, or $319 billed yearly

See [Mouseflow's pricing](https://mouseflow.com/pricing/).

### 8. Contentsquare (formerly Hotjar)

**Best for:** Replays with surveys and heatmaps
**Pricing:** Free plan available, paid from $49 a month
**Website:** [contentsquare.com](https://contentsquare.com/)

![Contentsquare's session replay page](images/contentsquare-replay.webp)

If you used Hotjar recordings in the past, this is their new home. Hotjar no longer takes new accounts, and its website sends you to Contentsquare.

Its strength is the mix. You can ask visitors a question with a survey, then watch the visit of someone who gave a grumpy answer. Hearing and seeing the same problem makes it much easier to believe.

Here are Contentsquare's main features:

- Replays for 5% of sessions, up to 10,000 a month (Free)
- Heatmaps, funnels and basic surveys (Free)
- Replays for 15% of sessions, or all 7,000 on the smallest size (Growth)
- AI summaries of a replay and a frustration score (Growth)
- Up to 100% of sessions recorded (Pro)

A few things to weigh up:

- On the free plan, you're unlikely to find one particular customer's visit, because 19 out of 20 aren't recorded.
- Replays stay available for 1 month on Free and 2 months on Growth.

Overall, it's a good choice for spotting patterns across a busy website, and less suited to support questions.

#### Contentsquare pricing

- **Free:** up to 200,000 sessions a month, with 5% recorded
- **Growth:** $49 a month for 7,000 sessions, or $39 billed yearly
- **Pro and Enterprise:** custom

See [Contentsquare's pricing](https://contentsquare.com/pricing/).

## Recording people with care

A replay can feel a bit like looking over someone's shoulder. Most visitors don't expect it, so it's on us to be respectful. Here's a short checklist to go through before you switch anything on:

1. **Hide text and form fields by default.** Then show only what you need. Sentry hides all text and images out of the box, and most tools have a similar setting.
2. **Skip the sensitive pages.** Checkout, medical forms and private messages are good ones to leave out.
3. **Get consent where it's required.** For visitors in the EU and UK, that generally means waiting for a yes before you record.
4. **Mention it in your privacy policy.** One clear sentence is better than a paragraph of legal words.
5. **Limit who can watch, and for how long you keep it.** Fewer people and shorter storage mean less that can go wrong.

Try recording yourself first. Fill in your own form with a made-up name, watch the replay, and check what shows. It takes five minutes, and it catches most mistakes before a customer is involved.

If you work with health, banking or children's data, please ask a privacy lawyer before you start.

## How to choose

Ask who will be watching the replays, since that usually settles it:

- **A marketer or business owner:** start with Clarity. Move to Mouseflow if you want longer history, or Contentsquare if you'd like surveys.
- **A product manager:** go with PostHog, or Fullstory in a bigger company.
- **A developer or support person:** choose LogRocket, or Sentry if it's already in place.
- **A security team with strict rules:** look at OpenReplay on your own server.

Then check two numbers on the pricing page: the share of visits recorded, and how many days they're kept. If your customers tend to report problems two weeks later, 30 days is a bit tight.

## FAQs

### Is session replay legal?

In most places, yes, if you tell people and get consent where the law asks for it. The risk comes from recording things you shouldn't, such as card numbers or health details. Hiding text by default takes care of a lot of that.

### What's the best free session replay tool?

Clarity is the easiest answer, because it's free with no traffic limit. Fullstory's free plan covers 30,000 sessions a month, and PostHog's covers 5,000 recordings with more technical detail.

### Can session replay tools see passwords?

Good ones hide password fields before anything is sent. It's still wise to test your own forms, especially if they were custom built, because an unusual field might not be recognized.

### How many recordings should I watch?

Five to ten about one specific problem is a good start. If three people get stuck in the same place, you've found something worth fixing, and you can stop watching.

### Do I need heatmaps as well?

They help you decide where to look. A heatmap shows which part of a page is causing trouble, and a replay shows why. See our list of the [best heatmap tools](#best-heatmap-tools) if you'd like to add one.

## Where to go from here

Think of the last complaint you couldn't reproduce. Install the tool that fits your team, set it to hide text, and wait for that problem to come around again. Watching it happen once will probably teach you more than a month of guessing.

If you sell subscriptions, it also helps to know which visitors became customers before you decide whose problems to fix first. Our own [PulseARR](https://pulsearr.com/) can show that side, and our guide to [customer journey analytics tools](#best-customer-journey-analytics-tools) covers others that do. Be patient with what you see in those recordings. Every confused click is someone who was trying to use the thing you made.
