---
title: How to Track Newsletter Sponsorship ROI
description: Learn the break-even sum to do before you book a newsletter ad, how to tag each issue, and how to tell real clicks and customers from the noise.
publish: 2027-02-17T11:08:00-05:00
---

Divide the price of the ad by what a customer is worth to you. That's how many customers it has to bring before you're even. A $900 sponsorship with customers worth $300 each needs 3 of them.

If you do that one sum before booking, you'll avoid most of the disappointing ones. Then it's a matter of finding out how many customers you really got, and newsletters make that easier than most channels, because everything starts with a link you wrote yourself.

Here's how to do both. We make PulseARR, which shows the revenue each campaign brings through Stripe, and you'll see it mentioned where it helps.

## Before you pay: the break-even sum

Say a newsletter with 30,000 subscribers offers you a spot for $900. Work backward from there.

**Step 1. What's a customer worth?** Your plan is $30 a month, and people stay about 12 months on average. That's $360. After hosting, support and payment fees you keep about 80%, so $288.

**Step 2. How many customers do you need?** $900 ÷ $288 = 3.1, so 4 to be safely past even.

**Step 3. How many visitors does that take?** If 1 in 100 visitors ends up paying, you need about 400.

**Step 4. Is that likely?** Ask the publisher how many clicks recent sponsors got. If the answer is "usually 150 to 200", then 400 isn't realistic, and you've just saved $900. If it's "400 to 600", you've got a fair shot.

Here's the same sum for a few prices, using $288 per customer and 1 paying customer for every 100 visitors:

| Price of the ad | Customers to break even | Clicks you'd need |
|---|---|---|
| $250 | 1 | 100 |
| $500 | 2 | 200 |
| $900 | 4 | 400 |
| $2,000 | 7 | 700 |
| $5,000 | 18 | 1,800 |

Change the two assumptions to your own numbers, because they decide everything. If your plan costs $200 a month, a small list of the right people can pay off with one customer. If it's $9, you'd need a crowd.

### Questions worth asking the publisher

- How many clicks did the last three sponsors in this spot get?
- Are those clicks from people, or does the number include automatic ones?
- Where in the email does the ad sit, and who else is in the issue?
- Can I see a past sponsor's ad that did well?

A good publisher will answer these happily. The second one may sound picky, and there's a reason for it, which comes next.

## Why the click count can be too high

Many companies run their email through security software that opens every link to check it's safe. Each check can look like a click. Newsletter platforms know about this. beehiiv, for example, has [a separate count of verified clicks](https://www.beehiiv.com/support/article/28404633659159-understanding-verified-clicks-for-accurate-email-engagement-metrics) that tries to leave those out.

Business newsletters tend to be read at work, so they can have more of this. You might hear "520 clicks" from the publisher and see 340 visitors on your site. Nobody's cheating you. Your analytics tool only counts a visitor when a browser loads your page and runs the script, and most scanners don't do that. So for your own sums, use your own number.

## Tag every issue on its own

Give each issue its own tag, a label on the end of the link that your analytics tool can read. (If tags are new to you, start with [UTM parameters](#utm-parameters).) It's tempting to use the same link for all four weeks of a booking, and then you'd never know that week 1 did all the work.

```
https://yoursite.com/founders?utm_source=founder-weekly&utm_medium=sponsorship&utm_campaign=founder-weekly-2027-02-09
```

- **Source** is the newsletter's name.
- **Medium** is `sponsorship`, so paid spots stay apart from your own email list. In PulseARR, choose `paid` if you'd like these to land in the Paid channel next to your ads. And try to avoid `newsletter` for both, or your own subscribers and someone else's get mixed together.
- **Campaign** is the newsletter plus the date of the issue.

If an issue has two links, such as a banner and a line of text, you can give each its own ending: `-banner` and `-text`.

Send the finished link to the publisher in a plain text file or message, and ask for a test email. Then click it. Some email tools wrap links in their own tracking, and it's good to see with your own eyes that the tags survive the trip.

### A page just for those readers

A page that says "Welcome, Founder Weekly readers" with the offer from the ad usually beats your homepage. It tells people they're in the right place. It also gives you a backup: anyone who lands on that page came from that newsletter, even if the tag goes missing.

## After it goes out: three dates to look at

**Day 3.** Most of the clicks are in by now. Count visitors and sign-ups. If there are far fewer visitors than promised, this is when to write a friendly note to the publisher.

**Day 30.** Trials have ended for most people. Count new customers and new MRR, which is monthly recurring revenue, the money your subscriptions bring in each month.

**Day 90.** See who's still paying. This is your real answer.

Here's how three made-up bookings looked:

| Issue | Price | Visitors | Sign-ups | Customers at day 30 | Still paying at day 90 | New MRR at day 90 |
|---|---|---|---|---|---|---|
| Founder Weekly, Feb 9 | $900 | 340 | 22 | 5 | 5 | $150 |
| Design Digest, Feb 11 | $600 | 710 | 48 | 3 | 1 | $30 |
| Ops Notes, Feb 17 | $250 | 60 | 7 | 2 | 2 | $60 |

Design Digest won on visitors and sign-ups. If you'd decided on day 3, you would have booked it again. By day 90 it had the worst result of the three.

Now the ROI, using $288 of value for each customer who stayed:

- **Founder Weekly:** 5 × $288 = $1,440. ($1,440 − $900) ÷ $900 = **60%**
- **Design Digest:** 1 × $288 = $288. ($288 − $600) ÷ $600 = **−52%**
- **Ops Notes:** 2 × $288 = $576. ($576 − $250) ÷ $250 = **130%**

The little one had the best return. It also rests on two customers, so the sensible move is to book Ops Notes again before you call it a winner.

## Keeping track without a headache

For a handful of sponsorships, a spreadsheet does the job. Save the campaign tag with each new account, then once a month count how many of those accounts are paying.

If you'd rather not do it by hand, a tool that links visits to payments will. In PulseARR, each campaign gets a row with visitors, new customers and new MRR, and a view named "Who stays" shows how many were still paying after one, three or six months. It doesn't know what you paid for the ad, so the price column stays in your spreadsheet.

Some readers won't click. They'll remember the name and look you up later. A "How did you hear about us?" question catches a few of them, and a discount code used only in that newsletter catches a few more. Don't add those on top of the click numbers without checking, since one person can appear in all three.

## When should you book a second issue?

One ad is a thin test. Readers often need to see a name more than once. But "it takes a few tries" can also be an expensive way to avoid the truth. Here's the rule we'd use:

| First issue's result | Next step |
|---|---|
| Past break-even | Book again, and ask for a price on four |
| Between half and break-even | One more, with a different headline or offer |
| Under half, with plenty of visitors | The audience clicked and didn't buy. Fix the page, or move on |
| Under half, with few visitors | The ad or the fit was off. Move on |

And keep an eye on results fading. By the third or fourth ad in the same newsletter, many of the likely buyers have seen you. Each issue's own tag will show you when it starts to dip.

## FAQs

### What is a good ROI for a newsletter sponsorship?

Anything above zero means you earned back more than you paid, counted over the customer's lifetime. Many companies want to get their money back within a year, since a lifetime is a forecast. Our [CAC payback guide](#cac-payback-period) shows how to work out the months.

### Should I pay a flat fee or pay per click?

Paying per click moves the risk to the publisher, so you usually pay more for each one. It suits a first test. Check how clicks are counted before you agree. A flat fee is often cheaper if the ad does well.

### How much should I spend on a first test?

An amount where losing all of it would be annoying and nothing worse. Two or three small newsletters teach you more than one big one, because you can compare them.

### Why doesn't my site's number match the publisher's?

Scanners add clicks on their side, and blocked scripts and quick exits remove visitors on yours. A gap of a fifth or a third isn't strange. If it's far bigger, ask how they count.

## Do the sum on your next offer

The next time a newsletter quotes you a price, work out your break-even customers before you reply. It takes two minutes and makes the conversation much easier. Once you have two or three running, [see how campaigns and new MRR line up in our demo](https://app.pulsearr.com/demo), and borrow the layout for your own spreadsheet if you like. We hope the next issue brings you some lovely customers.
