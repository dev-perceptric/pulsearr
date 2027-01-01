---
title: What Is CAC Payback, and How Do You Work It Out?
description: CAC payback is how many months a customer takes to repay what you spent to win them. Work it out per channel, with margin and churn in the picture.
publish: 2027-02-25T14:38:00-05:00
---

You spend $150 to win a customer. They pay you $59 a month, and you keep about $47 of that after hosting, support and card fees. After a little more than three months, they've paid you back. From then on, they're earning you money.

That's CAC payback: the number of months it takes a new customer to cover the cost of winning them. CAC stands for customer acquisition cost.

It's one of the kinder metrics for a small company. You don't need years of history, and the answer is in months, so everybody understands it.

## The formula

**CAC payback in months = CAC ÷ (monthly revenue per new customer × gross margin)**

You need three things:

- **CAC:** what you spent on marketing and sales, divided by the customers it brought.
- **Monthly revenue per new customer:** new MRR (monthly recurring revenue) divided by new customers.
- **Gross margin:** the share of revenue left after the direct cost of serving people. To find yours, add up hosting, support and payment fees for a month and see what share of revenue remains.

There's a shortcut, because the number of customers cancels out:

**CAC payback = total spend ÷ (new MRR × gross margin)**

That one is easier by channel, since you only need the spend and the new MRR.

## Two channels, worked out

Let's compare a made-up newsletter sponsorship with some search ads. Gross margin is 80%.

| | Newsletter | Search ads |
|---|---|---|
| Spend | $900 | $2,400 |
| New customers | 6 | 10 |
| New MRR | $354 | $490 |
| CAC | $150 | $240 |
| New MRR per customer | $59 | $49 |
| After 80% margin | $47.20 | $39.20 |
| **Payback** | **3.2 months** | **6.1 months** |

The ads brought more customers and more MRR. If you'd stopped at "which worked better?", you'd have picked them. Per dollar, the newsletter pays back in about half the time, so the same money can be put to work again sooner.

That reuse is the reason payback matters when you're funding growth from your own pocket. $900 that returns in three months can be spent about four times a year. $900 that returns in a year is spent once.

Margin matters too. Without it, the newsletter would seem to pay back in 2.5 months and the ads in 4.9, and your plans would be a little too brave.

## What goes into CAC?

This is where two people can look at one campaign and disagree, so decide early.

| Cost | Include it? |
|---|---|
| Ad spend and sponsorship fees | Always |
| Freelancers, agencies and design for the campaign | Yes |
| Affiliate commission | Yes |
| Tools used only for marketing | Yes, if they add up to something |
| Salaries of marketing and sales people | Yes for a company-wide CAC, usually left out per channel |
| Your own time | Write it down separately |

About that last one. If you wrote five articles in a month and brought in four customers, the cash cost was zero and the payback is instant. It also took 30 hours. Try putting a modest hourly rate on it now and then, because "free" channels can be the most expensive ones you have.

If you leave salaries out, call the result "ad payback" or "channel payback" so nobody mistakes it for the full picture.

## Where to find each number

**Spend** is in your ad accounts and invoices. Use the month the campaign ran.

**New MRR by channel** is the harder one, because your ad platform knows about clicks and your billing tool knows about payments. You have a few choices:

- Ask new customers how they found you, and keep a list.
- Save the source at sign-up, and join it with payments in a spreadsheet.
- Use a tool that connects the two. PulseARR, which we make, matches each Stripe customer to their first visit and shows new MRR by channel, source and campaign. It doesn't import ad spend, so you bring that half yourself. DataFast can read Meta ad spend, if that's where your budget goes.

Here's a layout for your own sheet. Fill in the first three columns:

| A: Channel | B: Spend | C: New MRR | D: Margin | E: Payback in months |
|---|---|---|---|---|
| Newsletter | 900 | 354 | 0.8 | `=B2/(C2*D2)` |
| Search ads | 2400 | 490 | 0.8 | `=B3/(C3*D3)` |

## What happens when customers leave

The formula assumes everyone stays until you're paid back. Some won't. Here's how long those search ads really take if a share of their customers leaves each month:

| Customers lost each month | Month the $2,400 is earned back |
|---|---|
| 0% | 7th |
| 5% | 8th |
| 8% | 9th |
| 12% | 11th |
| 17% | Never |

Our assumption is that everyone pays at the start of each month, and that the margin stays at 80%. The simple formula says 6.1, which means it happens with the seventh payment.

The last row is the sobering one. At 17% a month, the group shrinks so quickly that all its future payments add up to about $2,306, just short of the spend. The simple formula still says 6.1 months, and you'd keep buying those ads.

So look at how long a channel's customers stay before you raise its budget. Our guide to [churn by acquisition channel](#churn-by-acquisition-channel) shows how.

## What's a good CAC payback?

The common advice is under 12 months. We'd suggest setting yours from two facts about your own company:

1. **How much cash do you have?** If you can only wait four months for money to return, then four months is your limit, whatever anyone else says.
2. **How long do customers stay?** Payback should be well inside the typical lifetime. If people leave after about ten months, a nine-month payback leaves almost nothing.

Yearly plans change the picture in a helpful way. If someone pays $588 up front for a $49 plan, you have the cash on day one, and a $240 CAC is covered at once. Payback by MRR would still say about six months. Both are useful: one for your bank balance, the other for comparing channels.

## Three mistakes to watch for

**Judging too early.** If people take three weeks to buy, last week's ads look awful today. Compare spend with the customers it eventually brought.

**Counting everyone.** Dividing ad spend by all new customers, including those from search and word of mouth, makes the ads look cheap. Use the customers from that channel only. For the whole company, do the reverse: all the spend and all the customers.

**Trusting tiny groups.** Six customers, as in our newsletter, is enough to run it again and not enough to triple the budget.

## FAQs

### What is the difference between CAC and CAC payback?

CAC is an amount, such as $150 per customer. CAC payback is a time, such as 3.2 months. The second one takes into account how much those customers pay you.

### Should I use gross margin in CAC payback?

Yes, if you can. Revenue that goes to hosting and fees can't repay your marketing. If you don't know your margin yet, 80% is a workable placeholder for a simple software product, and you can correct it later.

### Is CAC payback better than LTV to CAC?

For a young company, usually. LTV depends on a guess about the next few years, [as we explain here](#saas-ltv-calculation). Payback depends on the next few months.

### How do I calculate CAC for free channels?

Use the costs you can see, such as tools and freelancers, and note your hours next to them. Then you can compare an article with an advert in a fair way.

## Work out one tonight

Take your most recent paid campaign and fill in one row of the table. If it paid back faster than you feared, you've found somewhere to spend your next $100. Our guide to [spending your first $1,000 on marketing](#saas-marketing-budget) picks up from there.

And if the new MRR column is the one you can't fill, press a channel in the [PulseARR demo](https://app.pulsearr.com/demo) to see what it would look like.
