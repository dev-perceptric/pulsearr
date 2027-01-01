---
title: 15 Questions to Ask Your Analytics With AI
description: 15 prompts to ask Claude or ChatGPT about your traffic and revenue, each with a sample answer and what to do next. Copy them, change the dates and go.
publish: 2027-02-03T19:09:00-05:00
---

"How's my website doing?" is a hard question for an AI to answer well. "Which sources brought the most new revenue per visitor in the last 30 days, and how many customers is that based on?" is an easy one.

The difference is three ingredients: a period, a number, and what you want to compare. Here are 15 prompts that have all three. Copy one, change the details, and see what comes back.

You'll need to give the AI your data first, either by connecting an analytics tool or by attaching an export. We make PulseARR, which connects to Claude and ChatGPT, and the sample answers below use numbers from its public demo. That's sample data for an imaginary company, so the answers show you the shape to expect. Prompts about revenue need a tool that knows about payments.

## Paste this first

Start the chat with a few ground rules. They prevent most of the trouble:

```
You're helping me read my website and revenue numbers.
- Use only the data from the connected tool or the attached file.
- Always name the exact dates you used.
- Show the number of customers behind any percentage.
- If something isn't in the data, say so. Don't estimate it.
- Label any explanation of "why" as a guess.
```

MRR, which comes up a lot below, is monthly recurring revenue: what your subscriptions are worth each month.

## Questions about traffic and channels

### 1. What happened in the last 30 days?

```
Give me visitors, new customers, new MRR and conversion rate for the
last 30 days, next to the 30 days before.
```

**Sample answer:** "You had 12,545 visitors and 61 new customers, who added $4,689 in new MRR. That's a conversion rate of 0.49%."

**What to do with it:** use it as the opening line of any update. It also shows you that the connection works.

### 2. Which source earns the most per visitor?

```
For each source in the last 30 days, show visitors, new customers, new MRR
and new MRR per visitor. Sort by new MRR per visitor. Mark any row with
fewer than 5 customers.
```

**Sample answer,** with the six sources that brought the most new MRR:

| Source | Visitors | Customers | New MRR | Per visitor |
|---|---|---|---|---|
| ChatGPT | 607 | 11 | $1,289 | $2.12 |
| Perplexity (few customers) | 142 | 2 | $298 | $2.10 |
| Product Hunt | 1,529 | 8 | $442 | $0.29 |
| Direct | 2,075 | 9 | $591 | $0.28 |
| Google | 3,925 | 14 | $1,036 | $0.26 |
| X | 2,082 | 6 | $294 | $0.14 |

**What to do with it:** look for a source that's high on this list and low on visitors. That's where more effort may pay.

### 3. Where am I getting attention without customers?

```
Which sources are in my top 5 for visitors but not in my top 3 for new MRR?
Say how far apart the two rankings are.
```

**Sample answer:** "X is second for visitors with 2,082, and sixth for new MRR with $294. Product Hunt is fourth for both, with 1,529 visitors and $442."

**What to do with it:** ask whether those visitors are early in their decision or the wrong crowd. Reading the posts they came from usually tells you.

### 4. Which first page brings paying customers?

```
List the first pages people landed on in the last 30 days, with visitors and
new MRR for each. Which page does the most with the fewest visitors?
```

**Sample answer:** "Your comparison page brought $1,786 in new MRR from 962 visitors, about $1.86 each. Your homepage brought $1,424 from 6,980, about $0.20 each."

**What to do with it:** write a second page like the winner, and link to it from busier ones.

### 5. Is my website worse on phones?

```
Compare visitors and new MRR by device for the last 30 days. Work out
new MRR per visitor for each.
```

**Sample answer:** "Computers brought 6,757 visitors and $3,207, or $0.47 each. Phones brought 5,359 and $1,482, or $0.28 each."

**What to do with it:** try signing up on your own phone before you blame the design. People often browse on a phone and pay at a desk, so part of this gap is normal.

### 6. Is there a country I'm overlooking?

```
Show new MRR per visitor by country for countries with at least 200
visitors in the last 30 days. Which ones are above my average?
```

**Sample answer:** "Your average is $0.37. Singapore is furthest above it, at $1.30 from 267 visitors. The Netherlands follows at $0.70 from 493, and the United Kingdom at $0.57 from 1,217."

**What to do with it:** check how many customers are behind it. If Singapore is two people, keep an eye on it and change nothing yet.

## Questions about revenue

### 7. What changed our MRR this quarter?

```
Show how MRR changed over the last 13 weeks, split into new, expansion,
reactivation, contraction and churned. Which part made the biggest difference?
```

**Sample answer:** "MRR went from $14,326 to $24,102, up $9,776. New customers added $10,904, upgrades $550 and returning customers $98. Downgrades took $300 and cancellations $1,476."

**What to do with it:** if one part is doing nearly all the work, as new customers are here, ask what happens in a month when it slows down. Our guide to [net new MRR](#net-new-mrr) explains the five parts.

### 8. Who left, and how much did they pay?

```
List everyone who canceled in the last 30 days: what they paid, how long
they'd been a customer, and where they first came from. Largest first.
```

**Sample answer,** first line only: "Felix Eastwick canceled yesterday. He was paying $49 a month and first came from Google."

**What to do with it:** write to the top three personally. Ask one question, and don't try to win them back in the same message.

### 9. Are we on track for our goal?

```
How much new MRR have we added in the last 30 days, and how far is that
from our goal? At this pace, how many more average customers do we need?
```

**Sample answer:** "You're at $4,689 of $6,000, which is 78%. There's $1,311 to go. Your average new customer brings about $77, so that's around 18 more."

**What to do with it:** turn 18 customers into visitors, using your conversion rate, and see whether it's possible. The steps are in [setting a monthly MRR goal](#mrr-growth-rate).

### 10. Was there an unusual week?

```
Look at new MRR by week for the last 13 weeks. Point out any week that's far
from the usual range, and tell me what the usual range is.
```

**Sample answer:** "Most weeks were between $442 and $988. One week reached $1,634, well above the rest."

**What to do with it:** find out what you did that week. If the answer is "nothing", look at the customers, because one large sale may explain all of it.

### 11. Which payments need attention?

```
Show failed payments from the last 14 days, with the customer, the amount
and whether they've paid since.
```

**Sample answer:** "Callum Lindqvist's payment of $49 failed today, and I don't see a later payment."

**What to do with it:** a short, friendly note about an expired card is often enough. Skip the word "overdue".

## Questions that check the answers

### 12. How sure can we be?

```
For your last answer, how many customers is each number based on? If one
customer more or less would change the conclusion, tell me.
```

**Sample answer:** "Perplexity's $2.10 per visitor rests on 2 customers. Without one of them, it could fall by half or more. ChatGPT's rests on 11, so it's steadier."

**What to do with it:** ask this after any surprising answer. It's the most valuable prompt in this list.

### 13. What else could explain this?

```
Give me three possible reasons for that change. For each one, say what in
the data supports it, and what we'd need to look at to rule it out.
```

**Sample answer:** "One: last week's launch brought more people ready to buy. The data shows more visitors from Product Hunt. To rule it out, compare conversion by source for both weeks."

**What to do with it:** pick the one that's quickest to check. You're looking for a reason to drop an idea, which is faster than proving it.

### 14. What can't you tell me?

```
What would you need to know to answer "should we spend more on search ads?"
Which parts are in the data you have, and which are missing?
```

**Sample answer:** "I can see visitors, customers and new MRR from search. I can't see what you spent, so I can't say what a customer cost."

**What to do with it:** fetch the missing piece and paste it in. This prompt also stops you from asking for advice the data can't support.

### 15. Explain it to someone busy

```
Summarize this chat for a co-founder in five lines: what happened, the one
number that matters, what we think caused it, how sure we are, and what
we'll do next. Use plain words.
```

**Sample answer:** "New MRR was $4,689 in 30 days. The number to notice is $2.12 per visitor from ChatGPT, against $0.37 on average. We think our comparison page is being recommended, which is a guess. It's based on 11 customers. Next, we'll write two more comparison pages."

**What to do with it:** send it, after checking every number against a screen. If you do this each week, save it as a [weekly report](#saas-weekly-report).

## When an answer looks wrong

It happens, and there's usually a dull reason:

- **The dates differ.** Ask for them, and check the time zone.
- **It used the wrong tool.** Name the one you want: "Use PulseARR for this."
- **It remembered an earlier number.** Ask it to look the figure up again, or start a new chat.
- **Your question had two meanings.** "New customers" could include people who came back. Say which.

Always check a number on the original screen before it goes into a board deck or an email to investors.

## FAQs

### What is the best AI for analyzing data?

Claude and ChatGPT can both do everything on this page. The connection to your data and the clarity of your question matter more than which of the two you choose.

### Can I use these prompts without connecting anything?

Yes. Export a report as a CSV, remove names and emails, and attach it. Your answers will only be as fresh as the file.

### How do I stop AI from making up numbers?

Tell it to use only the data provided, ask for counts and dates, and test it with a question you know the answer to. It won't be perfect, so keep checking anything important.

### Can AI replace my analytics dashboard?

They work better as a pair. A dashboard is quicker for the numbers you look at every week. AI is better for the follow-up question nobody built a chart for.

## Save your favorites

Three or four of these will suit you, and the rest won't. Keep the good ones in a note with your usual dates filled in.

If you don't have a tool to point them at yet, you can look through the numbers behind these answers in the [PulseARR demo](https://app.pulsearr.com/demo). To set up a connection, see [how to connect Claude to your website analytics](#claude-analytics).
