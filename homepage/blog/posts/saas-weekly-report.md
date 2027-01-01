---
title: How to Write a Weekly SaaS Report With Claude
description: A copyable prompt, a five-part template and a finished example for a weekly SaaS report that Claude drafts from your numbers and you check in minutes.
publish: 2027-02-13T08:43:00-05:00
---

It's Monday, 9:10. Your co-founder asks how last week went, and you open four tabs to find out. By 9:45 you've typed three numbers into a message, and nobody is sure what they mean.

A weekly report fixes that if it's short and looks the same every time. Claude can do most of the typing. You connect it to your numbers, give it a template, and check the draft before it goes out. Plan on half an hour to set up, then about ten minutes a week.

Below are the template, the prompt and a finished example. We make PulseARR, and we'll use it as the data source because Claude can read traffic and revenue from it in one place. The same prompt works with other tools, or with two exported files.

## What a good weekly report has in it

Five parts, each with a job:

| Part | The question it answers | Length |
|---|---|---|
| 1. The headline | Was it a good week? | One sentence |
| 2. The numbers | What changed since last week? | One table |
| 3. What moved | Which customers and channels did it? | Two to four lines |
| 4. Watch | What could become a problem? | One or two lines |
| 5. Next | What will we do about it? | Up to three items, each with a name |

You'll write part 5 yourself. Claude doesn't know who's on holiday or what you promised a customer on Thursday.

Keep it to one screen. If people have to scroll, they'll save it for later, and later rarely comes.

## Step 1: Give Claude your numbers

**With a connection.** In Claude, open Connectors, add a custom connector, and paste `https://app.pulsearr.com/mcp`. Sign in, choose your workspace, and select Allow. The [full steps are here](#claude-analytics), including Google Analytics.

**With files.** Download last week's traffic from your analytics tool and the "Customer MRR changes" report from Stripe's Billing overview. Remove names and emails you don't need, and attach both.

MRR is monthly recurring revenue, the monthly value of your subscriptions. If you use two sources, decide which one MRR comes from and always use that one.

## Step 2: Copy the prompt

Change the parts in capitals:

```
Write our weekly report for the week of MONDAY DATE to SUNDAY DATE.
Use PulseARR for every number. Compare with the seven days before.

Before you write, look up:
- MRR at the end of the week, and its change, split into new, expansion,
  reactivation, contraction and churned
- visitors, new customers and conversion rate
- visitors, new customers and new MRR by channel
- who started paying, who upgraded, who downgraded and who canceled
- failed payments
- progress toward our 30-day goal

Then write these parts, in this order:
1. Headline: one sentence, with the change in MRR.
2. Numbers: a table with this week, last week and the change.
3. What moved: up to four short lines. Name the channel or plan, and give
   the number of customers.
4. Watch: up to two things that could become a problem, with the evidence.
5. Next: leave this empty for me.

Rules:
- Plain words, under 250 words without the table.
- Write rates as percentages and show the counts behind them.
- If a number isn't available, write "not available".
- Only say why something happened if the data shows it. Otherwise
  write "We don't know why yet."
- Don't name individual customers.
```

The rule about "why" does a lot of work. Without it, you'll get a smooth story for every wobble, and after a few weeks nobody can tell the stories from the facts.

Keep the last line if your report goes to a wide group. Take it out if it's for two founders who'd like to know that Dana left.

## Step 3: Check four things

Read the draft with your dashboard open beside it:

1. **The dates.** Monday to Sunday, and the week before it. This is where most errors begin.
2. **The sum.** New + expansion + reactivation - contraction - churned should equal the change in MRR.
3. **One number at random.** If it's right, the rest usually are. If it's wrong, check them all.
4. **Every "because".** Can you point to the evidence? If not, delete it.

## Step 4: Add the part only you can write

Fill in "Next" with one to three actions, and put a name and a day on each. "Look into churn" will still be there next Monday. "Sam calls the two people who left, by Wednesday" won't.

## A finished example

Here's what you could end up with. The company and all its numbers are made up.

> **Week of December 14 to 20**
>
> **MRR grew by $255 to $12,735, our best week this month, thanks to one newsletter.**

| | This week | Last week | Change |
|---|---|---|---|
| MRR | $12,735 | $12,480 | +$255 |
| New MRR | $412 | $290 | +$122 |
| Expansion | $60 | $30 | +$30 |
| Lost (downgrades and cancellations) | $217 | $179 | +$38 |
| Visitors | 2,140 | 1,905 | +12% |
| New customers | 6 | 5 | +1 |
| Visitor to customer rate | 0.28% | 0.26% | +0.02 points |

> **What moved**
>
> - The newsletter swap brought 310 visitors, 3 customers and $265 in new MRR. That's 64% of the week's new MRR.
> - Search brought 880 visitors, 2 customers and $98.
> - Social brought 430 visitors and no customers.
> - Three customers canceled, worth $177. One more moved to a smaller plan, worth $40.
>
> **Watch**
>
> - Cancellations and downgrades rose for the second week. We don't know why yet.
> - We're at $1,190 of our $1,500 goal for 30 days, with $310 to go.
>
> **Next**
>
> - Priya asks the newsletter's owner about a second swap, by Tuesday.
> - Sam calls the three people who left, by Wednesday.

Try the check from step 3 on it: $412 + $60 - $177 - $40 = $255. It adds up.

Notice how little it says. There's no list of page views, no chart of followers and no paragraph about industry trends. A reader knows what happened and who's doing what in under a minute.

## Make it run by itself

On paid plans, Claude can [run a task on a schedule](https://support.claude.com/en/articles/13854387), and that includes using your connectors. Create a scheduled task, paste the prompt with "last week, Monday to Sunday" in place of the dates, and set it for Monday morning. If a connector tool is set to always ask first, the task may wait for you, so check its approval setting.

We'd run it by hand for three or four weeks first. You'll want to adjust the wording, and it's easier to do that while you're watching. After that, let it write the draft, and keep reading it before it's sent. A wrong number that arrives automatically every Monday does more harm than no report at all.

If you'd rather have no AI involved, PulseARR also sends its own email each Monday with your MRR, what moved it, who left and where new customers came from. Some teams start from that and add their own "Next".

## Small changes for different readers

- **For investors:** make it monthly, add MRR growth and cash left, and lead with the thing you need help with.
- **For a marketing team:** move the channel lines to the top, and add the campaign names.
- **For yourself:** keep the headline and "Watch", and skip everything else. A solo founder can do this in four lines.

If you aren't sure which numbers belong in the table, our guide to a [SaaS metrics dashboard](#saas-metrics-dashboard) lists ten and explains the order.

## FAQs

### What should a weekly SaaS report include?

MRR and what changed it, new and lost customers, traffic, conversion, and the channels behind the change. Finish with one to three actions. Leave out anything that hasn't led to a decision lately.

### Is a weekly report too often for a small company?

For revenue trends, maybe, since a week is short and noisy. It's still useful for noticing things early and for keeping a habit. Judge direction by the month, and use the weekly note to spot surprises.

### Can ChatGPT write this report too?

Yes. The prompt works in ChatGPT with the same connection or the same files. Custom connections there depend on your plan.

### How do I keep the report consistent from week to week?

Keep the prompt in a shared document, change only the dates, and paste last week's report in as an example. Claude will follow the same shape.

## Send your first one this week

It doesn't have to be polished. Run the prompt, fix what's wrong, and send it to one person who'll tell you what they skipped. Cut that part, and next week's will be better.

For a look at the kind of data Claude would be drawing from, the [PulseARR demo](https://app.pulsearr.com/demo) has a full sample company inside.
