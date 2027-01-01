---
title: NRR vs GRR: What's the Difference?
description: NRR counts upgrades and GRR ignores them. Follow five customers through both formulas and see how 112% and 66% can describe the same business.
publish: 2027-02-03T11:23:00-05:00
---

A company tells you its net revenue retention is 112%. Sounds great. Its gross revenue retention, over the same year and the same customers, is 66%. Now you're a little worried, and you should be.

Both numbers start with a group of existing customers and ask how much of their revenue is left later. **NRR includes upgrades. GRR doesn't.** That's the whole difference, and it's enough to turn a leaky business into a healthy-looking one.

Let's work through both with five customers, so you can see how that happens.

## The two definitions

**Net revenue retention (NRR)** is what a group of customers pays you now, divided by what the same group paid at the start. Upgrades, downgrades and cancellations all count. It can go above 100%.

**Gross revenue retention (GRR)** is the same calculation with one limit: no customer can count for more than they paid at the start. It shows what you kept before any upgrades helped. It can never go above 100%.

New customers stay out of both. They weren't there at the start, so there was nothing to retain.

## One group of customers, both formulas

These five made-up companies were all paying on January 1. The next columns show what they pay on December 31.

| Customer | January 1 | December 31 | Counts for NRR | Counts for GRR |
|---|---|---|---|---|
| Alder | $200 | $200 | $200 | $200 |
| Birch | $200 | $600 | $600 | $200 |
| Cedar | $100 | $60 | $60 | $60 |
| Dogwood | $300 | $0 | $0 | $0 |
| Elm | $200 | $260 | $260 | $200 |
| **Total** | **$1,000** | **$1,120** | **$1,120** | **$660** |

- **NRR** = $1,120 ÷ $1,000 = **112%**
- **GRR** = $660 ÷ $1,000 = **66%**

Birch tripled its plan. In the NRR column that adds $400 and covers the loss of Dogwood with room to spare. In the GRR column Birch counts for $200, as it did in January, and Dogwood's absence is plain to see.

Now imagine Birch leaves next year. NRR would fall off a cliff, and GRR had been warning you all along.

If a sixth company, Fir, signed up in June for $150, it doesn't appear anywhere. You'd find it under new MRR.

## Which one should you look at?

| Your question | Number | Reason |
|---|---|---|
| Do people keep finding this worth paying for? | GRR | Upgrades can't cover up people leaving |
| Would we grow with no new customers at all? | NRR | Above 100% means yes |
| Is our upgrade path working? | The gap between them | The gap is made of expansion |
| Is one big account carrying us? | Both | High NRR with low GRR is the clue |

If you only have time for one and your plans have a single price, use GRR. With no way to upgrade, the two will be almost the same, and GRR is the harder one to fool.

## Reading the two together

- **Both high:** people stay and spend more. Put your energy into finding more of them.
- **NRR high, GRR low:** a few customers are growing fast while others leave. Find out what the growing ones have in common.
- **Both low:** new sales are refilling a leaking bucket. Fixing that will usually pay back faster than another campaign.
- **NRR barely above GRR:** people stay, and there's nothing for them to grow into. A second plan or a seat price could help.

## The shortcut formulas, and when they slip

You'll often see these written with MRR movements. (MRR is monthly recurring revenue.)

- NRR = (starting MRR + expansion - contraction - churned) ÷ starting MRR
- GRR = (starting MRR - contraction - churned) ÷ starting MRR

They're handy, since you don't need a list of customers. They can drift from the customer-by-customer method in two situations.

**Someone goes up and then down.** A customer starts at $100, upgrades to $180 in March and returns to $100 in July. By the customer method they're a clean 100% in both metrics. The shortcut GRR subtracts $80 of contraction and never credits the upgrade, so it shows $20.

**Someone joins and leaves inside the period.** Their cancellation lands in churned MRR although they were never part of the starting group. The shortcut blames your existing customers for it.

PulseARR, which we make, uses the customer method. It takes everyone with MRR on the day before the period begins, looks at what each pays on the last day, and caps each one for GRR. If your tool gives a slightly different figure, this is a likely reason.

## Mind the time window

An NRR of 97% is strong for a year and alarming for a month. Losing 3% every month compounds to about 69% after twelve.

Investors and public companies usually talk about a trailing 12-month figure. Dashboards often show a single month, because that's the period you picked. Before you compare yours with anyone else's, check both the window and the formula.

To get a yearly figure from your own data, take last year's customers as your starting group and see what they pay today. Younger than a year? Use a three- or six-month window, and write "over 6 months" next to it.

## How to work it out in a spreadsheet

1. List every customer who was paying on your start date, with their MRR in column B.
2. Put their MRR on the end date in column C, with 0 for anyone who left.
3. NRR is `=SUM(C2:C100)/SUM(B2:B100)`.
4. For GRR, add column D with `=MIN(B2,C2)` and copy it down. Then use `=SUM(D2:D100)/SUM(B2:B100)`.

The step to be careful with is the first. If you build the list from today's customers, everyone who left is missing, and both numbers come out flattering. Start from an old export.

## FAQs

### Can GRR be higher than NRR?

No. NRR starts from the same losses and then adds upgrades, so it's always equal to GRR or above it. If yours are the other way around, a formula is mixed up.

### What is a good NRR for a small SaaS?

Above 100% means existing customers grow your revenue on their own, which is a lovely place to be. Many products for individuals and small teams sit under that, since there's less to upgrade to. Compare with your own past first.

### Is GRR the same as 100% minus revenue churn?

It's close. They match when churn includes downgrades and nobody moved twice or joined mid-period. Otherwise you'll see a small gap, for the reasons above.

### Do reactivated customers count in NRR?

It depends on the tool. By the customer method, someone who left before the period started isn't in the group, so their return doesn't count. Someone who left and came back within the period does.

## A small test for this afternoon

Take your ten largest customers from a year ago and look up what each pays now. That's enough to get a rough NRR and GRR in fifteen minutes. If the two are far apart, you've learned who your business rests on.

From there, [calculating your churn rate](#saas-churn-rate) covers the loss side in more detail, and [what net new MRR is](#net-new-mrr) brings new customers back into the picture.
