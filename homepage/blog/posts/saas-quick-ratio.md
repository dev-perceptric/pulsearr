---
title: What Is the SaaS Quick Ratio?
description: The SaaS quick ratio compares the MRR you gained with the MRR you lost. See a strong month and a weak month worked out, and when to ignore the number.
publish: 2027-02-16T13:25:00-05:00
---

Two months, and the same $2,400 from new customers in each. In one, the company keeps nearly all of it. In the other, most of it replaces customers who are leaving. The SaaS quick ratio is a single number that tells those two months apart.

**Quick ratio = MRR gained ÷ MRR lost**

MRR is monthly recurring revenue. A ratio of 4 means you added four dollars for every dollar you lost. At 1, you're standing still. Under 1, you're shrinking.

## The formula in full

**(New + expansion + reactivation) ÷ (contraction + churned)**

On top goes everything that raised MRR: first-time customers, upgrades and people who came back. Underneath goes everything that lowered it: downgrades and cancellations.

Some definitions, including [ChartMogul's](https://chartmogul.com/saas-metrics/quick-ratio/) and [Baremetrics'](https://baremetrics.com/academy/saas-quick-ratio), put only new and expansion MRR on top. In PulseARR, which is our own product, we include reactivation, because a returning customer is revenue gained. Unless lots of people come back to you, the two versions will be close.

## A strong month and a weak month

These numbers are invented, and the company is the same size in both:

| | Strong month | Weak month |
|---|---|---|
| New | $2,400 | $2,400 |
| Expansion | $600 | $200 |
| Reactivation | $100 | $0 |
| **Gained** | **$3,100** | **$2,600** |
| Contraction | $150 | $400 |
| Churned | $550 | $1,700 |
| **Lost** | **$700** | **$2,100** |
| Net new MRR | $2,400 | $500 |
| **Quick ratio** | **4.4** | **1.2** |

If you only tracked new customers, you'd say marketing did equally well in both. It did. The difference is in the lower half of the table.

In the weak month, 81 cents of every dollar gained went to replacing a dollar lost. You could double the advertising budget and most of the extra would leak out the same way. In the strong month, a bigger budget would actually make the company bigger.

## How to read your number

The [figure quoted most often](https://chartmogul.com/saas-metrics/quick-ratio/) as healthy is 4. It's a rule of thumb, so don't be discouraged if you're below it. Here's how we'd read the range for a small company:

| Quick ratio | What it suggests | A sensible next step |
|---|---|---|
| Under 1 | Losses are bigger than gains | Put new marketing on hold, and talk to people who left |
| 1 to 2 | You're growing with a lot of effort | Split attention between keeping and finding customers |
| 2 to 4 | Solid growth | Look for the single biggest cause of losses |
| Above 4 | Gains clearly lead | Check you have enough customers for this to mean much |

That last row isn't a joke. A very high ratio often belongs to a company that's too young to have lost anyone.

## When the quick ratio misleads you

### You're tiny

If you add $300 and lose nothing, you'd divide by zero, and there's no ratio at all. Lose one $10 customer and it's 30. Lose a $100 customer and it's 3. None of that says anything about your business. We'd wait until you lose a few customers in a typical month before paying attention.

### You're big, or slowing on purpose

A mature company with $500,000 in MRR adds less relative to its size, so its ratio drifts toward 2 even when customers are delighted. Retention is a better judge at that stage.

### One sale did all the work

A single $2,000 customer can lift the ratio for the whole month. Look at how many customers are behind the top half. If it's one, work out the ratio again without them.

### The speed is missing

Gaining $40 and losing $10 gives 4. So does gaining $40,000 and losing $10,000. The ratio describes quality, and [net new MRR](#net-new-mrr) gives you the amount. They belong side by side.

## Use a quarter, and the noise calms down

One month is jumpy for a small company, so try adding up three months of gains and dividing by three months of losses.

Say a team sees these three months:

| Month | Gained | Lost | Ratio |
|---|---|---|---|
| July | $900 | $150 | 6.0 |
| August | $500 | $450 | 1.1 |
| September | $850 | $300 | 2.8 |
| **Quarter** | **$2,250** | **$900** | **2.5** |

Month by month, this looks like triumph, disaster and recovery. Taken as a quarter it's a steady 2.5, and the next decision is much calmer.

One caution: add up the dollars first and then divide. Averaging 6.0, 1.1 and 2.8 gives 3.3, which is too generous, because it lets the small denominators shout.

## Two ways to raise it

You can add to the top or take away from the bottom. The bottom is usually the better place to start, for a reason you can see in the math.

Take the weak month: $2,600 gained and $2,100 lost. To get from 1.2 to 2, you could either:

- lift gains from $2,600 to $4,200, which is 62% more, or
- cut losses from $2,100 to $1,300, which is 38% less.

Neither is easy. Cutting losses needs a smaller change, and it keeps paying off in later months, because the people you keep are still there.

Good first places to look are failed payments, customers who never finished setting up, and [channels that bring people who leave quickly](#churn-by-acquisition-channel).

## FAQs

### What is a good quick ratio for SaaS?

Four is the common target. For a small team, anything comfortably above 2 over a full quarter is a good sign, provided it's based on more than a handful of customers.

### Is the SaaS quick ratio the same as the accounting one?

No, they only share a name. In accounting, the quick ratio compares cash and similar assets with bills that are due soon. It measures whether a company can pay what it owes.

### How often should I calculate it?

Once a quarter is plenty for most small companies. Monthly is fine if you show a three-month figure next to it.

### Can I calculate the quick ratio from Stripe?

Yes. Stripe's MRR growth report splits changes into new, reactivation, expansion, contraction and churn. Add up the first three, add up the last two, and divide.

## Put it in its place

Think of the quick ratio as a smoke alarm. It's a good way to notice something, and it won't tell you which room it's in. When it drops, go to the list of customers behind the losses and read the names.

PulseARR shows the ratio on the Revenue page, with the five parts right there when you want to dig. If you're putting together a page of numbers to watch, [our guide to building a SaaS metrics dashboard](#saas-metrics-dashboard) suggests where this one fits.
