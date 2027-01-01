---
title: "How Did You Hear About Us?" vs Attribution Software
description: A "how did you hear about us" survey and attribution software disagree for good reasons. See where they differ, which to believe and how to use both.
publish: 2027-03-05T08:19:00-05:00
---

A new customer writes "my friend Leo told me" in your sign-up form. Your analytics says the same person came from Google. Which one do you believe?

Both. Leo mentioned your product over dinner, and the customer searched for your name the next morning. The survey caught the reason, and the software caught the route. If you only had one of them, you'd either thank Google for Leo's work or have no idea how people find your website.

So our advice is to use the two together. A question on your sign-up form is free and takes ten minutes to add, and it sees things no script can. Software sees everyone, including the people who skip the question. Below you'll find where each one goes wrong, a made-up example with real arithmetic, and a way to combine them. (We make PulseARR, which is on the software side of this, so weigh that as you read.)

## What each one is good at

| | Survey question | Attribution software |
|---|---|---|
| Sees podcasts, friends, group chats | Yes | No |
| Sees which page, link or campaign | Rarely | Yes |
| Covers | Only those who answer | Most people whose browser allows it |
| Depends on | Memory | Cookies, tags and devices |
| Can be wrong because | People forget or guess | The chain of visits breaks |
| Cost | Free | From free to hundreds a month |

Their mistakes are different, and that's why they work well as a pair. When two sources with different weaknesses agree, you can be fairly confident.

## Where they disagree, and what it means

Here's a made-up month with 40 new customers, all of whom answered the question:

| | Survey says | Software says |
|---|---|---|
| Podcast | 9 | 0 |
| Friend or colleague | 8 | 0 |
| Google search | 11 | 19 |
| ChatGPT or another AI tool | 5 | 4 |
| LinkedIn | 4 | 3 |
| Newsletter sponsorship | 1 | 3 |
| Direct, or "don't remember" | 2 | 11 |
| **Total** | **40** | **40** |

Look at how the totals move. Podcasts and friends account for 17 people in the survey and nobody in the software. Those 17 had to arrive somehow, and the software shows it: Google and direct have 17 more people than the survey gives them (8 and 9).

That's the typical pattern. People hear about you somewhere that doesn't have links, then type your name into Google or the address bar.

The newsletter goes the other way. Three customers clicked a sponsored link, and only one remembered it. Small ads rarely stay in people's minds, even when they work.

## How big can the gap get?

One study gives an idea. In 2023, Refine Labs, a marketing agency, [published a comparison](https://www.refinelabs.com/article/hybrid-attribution-framework) of both methods over twelve months and 620 requests from potential buyers. Customers who named a podcast made up 53% of the revenue they won in that period. The software gave podcasts 0%.

Read that with some care. It's one agency's data from B2B companies, and the agency sells advice built on this idea and runs a podcast itself. Your gap will be different. The direction makes sense, though: a podcast has nothing to click, so software can't see it.

## Writing the question

Small choices here change the answers you get.

**Use an open text box.** A dropdown teaches people your list. They'll pick "Search engine" because it's first and close enough. In a text box, they write "a comment under a video about Notion templates", and now you know where to go.

**Ask at sign-up, and make it optional.** A week later, people have forgotten. If you make it required, some will type "asdf" and others will leave.

**Ask about the first time.** "How did you *first* hear about us?" gets you closer to the beginning of the story than "How did you find us?"

**Don't help too much.** Examples such as "Google, a friend, a podcast" in gray text push people toward those three. Leave it empty, or write "Anything you remember helps."

If you'd like one to copy:

> **How did you first hear about us?** (optional)
> Anything you remember helps.

## Reading 50 answers without losing an afternoon

Free text needs sorting. Give each answer two labels: **where** it happened, and **who or what** mentioned you.

| Answer | Where | Who or what |
|---|---|---|
| "a guy in my founders Slack" | Community | Private Slack |
| "google" | Search | Unknown |
| "chatgpt recommended you over two others" | AI tool | ChatGPT |
| "My boss uses it" | Word of mouth | Colleague |
| "I think twitter?" | Social | X, unsure |

Keep an "unsure" label and use it freely. An AI assistant can do the first pass for you if you remove names and emails first. Then read through its work once, because odd answers are the ones it'll file in the wrong place, and they're also the ones you'd most enjoy.

"Google" deserves special treatment. When someone says it, check the first page they landed on. If it was your homepage, they most likely searched for your name, so something else told them about you. If it was an article, Google really did introduce you.

## Combining the two

Put both columns next to each customer and use this simple order:

1. **Both agree:** you're done.
2. **The survey names something without links,** such as a podcast, a friend or an event: believe the survey.
3. **The software has a tagged campaign, and the survey says something vague** such as "online" or "can't remember": believe the software.
4. **Software says direct or unknown:** use the survey.
5. **They clearly conflict:** keep both, and count the survey for discovery and the software for the route.

After a couple of months, work out one number: of the customers your software calls "direct" or "Google, homepage", what share named a person, a podcast or a community? If it's 40%, you know that roughly four in ten of those rows are somebody else's work, even for customers who never answered.

With up to about 30 customers a month, you can do all this in a spreadsheet. Our guide to [tracking where sign-ups come from](#track-signup-source) shows how to save the answer and the source on the same row.

## When one of them is enough

**The survey alone** is fine if you have fewer than ten new customers a month or sell mostly through conversations. You'll know every story.

**Software alone** can do if people buy on their first visit and you grow through ads. There's little to remember, and the click is the whole story.

Almost everyone in between does better with both. If you're comparing options for the software half, our list of [revenue attribution software](#best-revenue-attribution-software) covers prices and limits.

## FAQs

### What is self-reported attribution?

It's when you ask customers how they heard about you and use the answer to credit a channel. "How did you hear about us?" on a sign-up form is the most common version.

### Should "How did you hear about us?" be a dropdown or a text box?

A text box gives richer and more surprising answers. Use a dropdown only when you get so many sign-ups that nobody could read them, and then add "Other" with a text field.

### How accurate are the answers?

They're a fair guide to what people remember, which is often the last or most memorable thing. Expect some to be vague or wrong. They're most useful in groups, and as a pointer to channels you can't measure.

### How many people answer an optional question?

It varies a lot with the form and the audience, so measure your own. If very few do, try moving it to the first screen after sign-up, where people are less focused on getting in.

## Add it before your next sign-up

Of everything we write about, this may be the best return on ten minutes. Add the question today, and read each answer as it arrives for the first month.

When you're ready for the other column, [PulseARR](https://pulsearr.com/) records the first visit of each Stripe customer, so you can put the route beside the reason.
