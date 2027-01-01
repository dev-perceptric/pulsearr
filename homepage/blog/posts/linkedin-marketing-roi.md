---
title: How to Measure LinkedIn Marketing for B2B SaaS
description: Link LinkedIn posts, messages and ads to real customers and revenue. See what gets lost between feed and sign-up, and how to fill the gap each month.
publish: 2027-02-09T16:27:00-05:00
---

Somebody reads your LinkedIn posts for four months. They never like one. Then their boss asks for a tool like yours, they type your name into Google, and they book a demo. Your report says the customer came from Google.

That's the real difficulty with measuring LinkedIn for a B2B company. The clicks are easy enough to count these days. The readers who never click are where most of the value hides, and you need a second method to see them. This guide gives you one method for each.

Full disclosure: PulseARR is our product, and it handles the first method for companies that bill through Stripe. The second needs nothing but a form and a spreadsheet.

## What counts as "return" here?

ROI, or return on investment, is what you gained minus what you spent, divided by what you spent. For a B2B company on LinkedIn, the two halves look like this:

- **What you gained:** new MRR from customers LinkedIn introduced. MRR is monthly recurring revenue, the total your subscriptions bring in each month.
- **What you spent:** ads, if you run any, and the hours you and your team put into posts, comments and messages.

Followers and impressions aren't in there. They're fine to watch as an early sign, a bit like noticing that more people stop at your shop window.

## Do LinkedIn clicks show up correctly?

Better than they used to. For years the worry was that LinkedIn's phone app hid where people came from, so visits landed in the "direct" pile. In SparkToro's 2023 test, about 14% of LinkedIn visits lost their source that way. When they [repeated it in December 2026](https://sparktoro.com/blog/dark-traffic-study-2026-google-analytics-missed-the-source-of-1-in-5-visits/), it was 1 visit out of 122.

That test used a link in a comment, and it didn't separate phones from computers. So it's encouraging, and it's no promise about every app version. The places where you still lose people are these:

| Where the link is | What the same test saw | What we'd do |
|---|---|---|
| A public post or comment | 121 of 122 visits credited to LinkedIn | Tag it if you want to know which post |
| A direct message | 15 of 17 credited | Tag it |
| Copied from LinkedIn into Slack | Slack got credit for none of 31 | Tag it, as the tag travels with the link |
| Somebody sees your post and searches your name | Counted as Google | Ask people at sign-up |

The Slack row matters more than it looks. In B2B, one person finds you and five people decide. The link gets passed around in chat, and if it has no tag, everyone who opens it is "direct".

## Method 1: follow the clicks

### Tag the links you control

LinkedIn doesn't add labels to the links in your normal posts, so you'd add your own:

```
https://yoursite.com/demo?utm_source=linkedin&utm_medium=social&utm_campaign=maria-posts
```

For B2B we like to name the campaign after the **person** who's posting. Company pages and personal profiles behave very differently, and you'd want to know whether the founder's posts or the company page bring customers. A short set is plenty:

| Who or what | `utm_medium` | `utm_campaign` |
|---|---|---|
| Founder's posts | social | maria-posts |
| Company page | social | company-page |
| Links in profiles | social | maria-profile |
| Messages to prospects | social | outreach-q1 |
| Ads | paid | the ad campaign's name |

### If you run LinkedIn ads

Campaign Manager can [fill in tracking details for you](https://www.linkedin.com/help/lms/answer/a5968064). You set the parameters once for a campaign, and LinkedIn adds them to each ad's link. Its automatic values are written in capital letters inside double braces, such as `{{CAMPAIGN_ID}}`. A typed-in name is easier to read later, so we'd use something like this:

```
utm_source=linkedin&utm_medium=paid&utm_campaign=ops-leaders-feb&li_campaign={{CAMPAIGN_ID}}
```

LinkedIn may also add its own click code, `li_fat_id`, which it uses [to match conversions back to ads](https://learn.microsoft.com/en-us/linkedin/marketing/conversions/enabling-first-party-cookies). You can leave that one alone.

### Join the clicks to customers

B2B sales take time. A visit in January might turn into a contract in April, started by one person and paid for by another. To keep the link between them, save the first visit's tag when someone signs up or fills in your demo form, and carry it into your CRM or your billing tool.

PulseARR does this for subscriptions in Stripe. You'd see LinkedIn with its visitors, new customers and new MRR, and each campaign name below it. If your customers sign contracts and pay by invoice outside Stripe, we can't see that money, and one of the tools in our [B2B attribution roundup](#best-b2b-attribution-software) would fit you better.

There's another B2B wrinkle. The person who clicked may not be the person who pays. If Sam from marketing reads your post and Priya from finance enters the card, a match by email fails. A match by a shared account works, so save the source on the *company account* in your app and not just on the person.

## Method 2: catch the people who never click

### Ask one question

Add "How did you first hear about us?" to your demo form or sign-up, with an open text box. Then read the answers. You'll see things like "saw Maria's posts about onboarding", and no link could ever have told you that.

Compare the two counts each quarter. Here's a made-up example with 40 new customers:

| | First click says LinkedIn | They say LinkedIn |
|---|---|---|
| Customers | 5 | 11 |

Some people will be in both groups. Say 4 of them are. Then LinkedIn touched 5 + 11 − 4 = 12 of the 40 customers, or 30%. The click data alone would have said 12.5%.

Which one's right? They answer different questions, so we'd report both, like this: "LinkedIn brought 5 customers directly, and 12 mention it or came through it." Anyone reading that can follow how you got there. Our page on the [how did you hear about us question](#how-did-you-hear-about-us-survey) has wording that gets better answers.

### Watch your name

When more people see you on LinkedIn, more of them search for you. Search Console shows how many times people searched your company's name and clicked. Write that figure down each month next to how often your team posted. If both rise together for a few months, that's a hint. It isn't proof, because a podcast or a launch could do the same.

## Put it together: a worked example

This company is invented. Over three months:

- Maria, the founder, spends 4 hours a week on LinkedIn. That's 52 hours, and at $75 an hour it's $3,900.
- They spend $2,600 on ads.
- Total cost: $6,500.

What came back:

| Source | New customers | New MRR | Cost | Months to pay back |
|---|---|---|---|---|
| Maria's posts (clicks) | 4 | $796 | $3,900 | 4.9 |
| Ads (clicks) | 2 | $398 | $2,600 | 6.5 |
| Said LinkedIn, no click | 6 | $1,194 | included above | |
| **Everything** | **12** | **$2,388** | **$6,500** | **2.7** |

Each customer pays $199 a month. By clicks only, LinkedIn pays for itself in about 5.4 months ($6,500 ÷ $1,194). Counting everyone who mentions it, 2.7 months. The truth is somewhere in between, and both answers say the same thing: keep going.

That's a useful trick in general. Work it out the strict way and the generous way. If both point in the same direction, you can stop arguing and decide.

## What can you learn from a single post?

Less than you'd hope. A B2B product may win a handful of customers a month in total, so no post will have enough on its own. Look at themes over a quarter: posts about customer problems, posts about your product, posts about running the company. Put the theme in your campaign name if you'd like to compare them.

Comments from the right people are worth noting too. Ten comments from heads of operations may matter more than a thousand likes from everyone else, if heads of operations are who you sell to.

## FAQs

### How long does LinkedIn take to work for B2B SaaS?

Plan for at least as long as your normal sales cycle, plus a couple of months for people to get used to seeing you. If it usually takes 60 days from first call to contract, judging LinkedIn after 30 days would be unfair to it.

### Does LinkedIn show who visited my website?

It can show groups, such as job titles and industries, if you add its Insight Tag to your site. It won't give you a list of names. In Europe and some other places you'd usually need visitors' permission first, so check that with someone who knows the law.

### Is it better to put the link in the post or in the comments?

We don't have solid data on which reaches more people, and advice on this changes every few months. For tracking there's no difference, as long as the link has a tag. Try each for a month and compare visits.

### Should I count the time I spend as a cost?

Yes, or LinkedIn will always look free. Use the rate you'd pay someone to do it for you. If you enjoy it and would do it anyway, you can note that too, next to the number.

## Where to begin this week

Put a tagged link in your own profile, and add the open question to your demo form. Both take less than ten minutes, and between them they cover the clickers and the quiet readers. In three months you'll have enough to fill in the table above with real names. If you sell through Stripe and want the first half done for you, take a look at [PulseARR's pricing](https://pulsearr.com/pricing/), where the free plan is a comfortable place to start.
