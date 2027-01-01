---
title: How to Track Affiliate Sales for SaaS
description: Pay affiliates correctly and find out which ones bring customers who stay. See what each tool is for, a worked payout, and three checks to run monthly.
publish: 2027-02-21T08:09:00-05:00
---

To track affiliate sales well, a subscription company needs two records. One says who to pay and how much. The other says whether the customers were worth it. An affiliate tool keeps the first. Your analytics, connected to your billing, keeps the second.

People often try to make one do both, and that's when odd things happen, such as paying a top bonus to the affiliate whose customers all cancel in month two. Let's set up each part properly and then put them side by side.

You'll notice PulseARR below. It's our own product, it does the second job for companies on Stripe, and it can't do the first. It doesn't create affiliate links, calculate commission or send payments.

## The two jobs, side by side

An affiliate is someone who recommends you in return for a share of the sale, called a commission.

| | The affiliate tool | Analytics with billing |
|---|---|---|
| The question | Who gets paid, and how much? | Are these good customers? |
| Creates partner links | Yes | No |
| Works out commission | Yes | No |
| Handles refunds and payouts | Yes | No |
| Compares affiliates with Google, ads and the rest | Rarely | Yes |
| Shows who's still paying after 6 months | Some do | Yes |
| If it's wrong | Somebody is paid the wrong amount | You make a poor decision |

That last row is why the affiliate tool's count should always win when it comes to money. If the two disagree about one sale, pay what your affiliate tool says, because that's what your partner can see as well.

## How affiliate tracking works for subscriptions

Say Maya writes a blog, and her link is `yoursite.com/?via=maya`.

1. A reader clicks it. A script from your affiliate tool notes "maya" in a cookie.
2. They sign up, and the cookie is connected to their account.
3. They pay through Stripe. The affiliate tool sees the payment and owes Maya a share.
4. They pay again next month. If your program pays recurring commission, Maya earns again.
5. They cancel or get a refund, and the commission stops or is taken back.

Steps 4 and 5 are what make software different from shoes. Look for a tool that follows the whole subscription. Rewardful, FirstPromoter and Tolt were built with this in mind, and we compare their fees in [the best affiliate tracking software](#best-affiliate-tracking-software).

### Decide these before you launch

- **How long a click counts.** If it's 30 days, Maya earns if the reader buys within 30 days. A product with a 14-day trial and a slow decision may need 60 or 90 to be fair.
- **Who wins when two affiliates helped.** Some tools let you choose the first or the last. Write your choice in your partner terms.
- **How long you pay.** Forever, for 12 months, or once. We'll do that sum in a minute.
- **When you pay.** Waiting 30 to 60 days after a sale leaves room for refunds.

## Work out a commission you can live with

Here's a made-up product at $50 a month, with an 80% gross margin. That's the share left after hosting, support and payment fees. So you keep $40 a month before commission. Customers stay 14 months on average.

| Program | What you pay in total | What you keep per customer |
|---|---|---|
| No affiliate | $0 | $560 |
| 30% for 12 months | 12 × $15 = $180 | $380 |
| 30% for as long as they stay | 14 × $15 = $210 | $350 |
| $100 once, after 60 days | $100 | $460 |

All three programs leave you with money. They ask for different things, though. Paying for as long as the customer stays rewards affiliates who send people that fit. Paying once is cheaper and rewards anyone who can get a sign-up to survive 60 days.

Now change one number. If an affiliate's customers stay 3 months instead of 14, you keep $120 before commission. Recurring 30% costs $45 and leaves $75. The one-off $100 leaves $20. So a one-time payment carries more risk for you when the customers might not last, and you can't know whether they last unless you look. That brings us to the second record.

## Check the quality of what you're paying for

Once a month, look at affiliate customers in the same report as everybody else. You want three things: how many, how much new MRR, and how many stay. MRR is monthly recurring revenue, the amount your subscriptions bring in each month.

In PulseARR, a visit through a link with `?via=` is placed in a channel called Affiliate, and the partner's code becomes its source. So Maya gets her own row without any extra tags. If your affiliate tool uses something else, such as `?ref=`, add `utm_medium=affiliate` and the partner's name as the source:

```
https://yoursite.com/?ref=maya&utm_source=maya&utm_medium=affiliate
```

The Channels screen has a view named "Who stays". It shows how many customers from each group were still paying after one, three, six and twelve months, and it puts a note beside groups with fewer than five customers so you don't read too much into them.

Any tool that connects sources to payments can do some version of this. If you don't have one, export your affiliate tool's customer list each quarter and mark who has canceled.

### Three checks worth doing

**1. Do affiliate customers stay as long as others?** Here's an invented example, six months after joining:

| Source | Customers | Still paying after 6 months | Share |
|---|---|---|---|
| Google | 60 | 45 | 75% |
| maya | 18 | 15 | 83% |
| dealhunter | 42 | 13 | 31% |

Dealhunter sent more than twice as many as Maya, and fewer of them are left. If you were going to raise somebody's commission, now you know whose.

**2. Were they already coming?** Look at the page where the affiliate's visitors arrive and how soon they buy. If nearly everybody lands on your pricing page and pays within minutes, the affiliate may be catching people who had already decided. Coupon sites do this: someone at your checkout searches "yourproduct discount code", clicks a link, and a commission appears. You can allow it or not, and it's good to decide on purpose.

**3. Is anyone buying through their own link?** Many affiliate tools flag this for you. If yours doesn't, compare affiliate emails with customer emails once in a while.

## Why the two counts won't match

They'll differ by a few sales, and here's what usually explains it:

| Your affiliate tool says | Your analytics says | Likely reason |
|---|---|---|
| A sale by maya | The customer came from Google | They found you on Google first, and clicked Maya's link later |
| A sale by maya | Unknown | The visit couldn't be matched to the payment |
| Nothing | The customer came from maya | The click was older than your cookie window, or they blocked the affiliate script |
| A sale by maya | A different price | One counts the first invoice and the other counts monthly revenue |

The first row is the common one. Affiliate tools often pay the *last* affiliate click, and PulseARR gives all the credit to the *first* visit. Both are doing what they promise. If this happens a lot with one partner, they're mostly helping people who already knew you, which can still be worth paying for. It's just a different service. There's more on this in [first-touch vs last-touch attribution](#first-touch-vs-last-touch-attribution).

## Look after the people as well as the numbers

A few habits keep a program healthy:

- **Share what you learn.** Telling Maya "your readers stay longer than anyone's" is a lovely message to get, and it tells her what to write next.
- **Warn before you change.** If you lower a rate, give notice and keep the old rate for existing customers if you can.
- **Ask for clear disclosure.** In the US, people who earn from a recommendation [need to say so plainly](https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers), close to the recommendation. Other countries have their own rules. Add it to your terms, and check the details with a lawyer.

And don't be too quick to drop a partner with a low number. Somebody who sent three customers that all stayed may only need a better page to link to.

## FAQs

### Can I track affiliates with UTM tags alone?

You can count visits and customers that way. You'd have to work out every commission by hand, including refunds, upgrades and cancellations. For two or three partners that's manageable. Beyond that, a proper affiliate tool is worth its price.

### Does Stripe have affiliate tracking built in?

Stripe handles payments and can store a label on each subscription, such as the affiliate's code. It doesn't run partner links or commissions for you. Most affiliate tools for SaaS connect to Stripe and read payments from there.

### Should affiliates earn on upgrades?

If you pay a percentage, it's common for the commission to follow the plan's price, and it gives partners a reason to send bigger customers. Whatever you decide, put it in writing, since this is where misunderstandings start.

### How many affiliates do I need before this is worth it?

Start with two or three people who already like your product. Once they bring a few customers between them, you'll know whether your commission and your page work. Then it makes sense to invite more.

## This month's homework

Take your affiliate list and add one column: how many of their customers are still paying. It takes half an hour by hand and tends to rearrange your favorites. If Stripe handles your billing, you can have that column kept up to date. The [PulseARR demo](https://app.pulsearr.com/demo/channels) has the "Who stays" view to try, and our free plan covers your first 2,500 events. Say hi to your partners from us.
