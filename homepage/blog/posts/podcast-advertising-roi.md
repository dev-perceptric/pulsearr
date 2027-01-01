---
title: How to Track Podcast Advertising Results
description: Nobody clicks a podcast. Use a short web address, a code and one question to count the customers it brings, and avoid counting the same person twice.
publish: 2027-02-28T18:48:00-05:00
---

Someone hears your ad while washing the dishes. Their hands are wet and their phone is across the room. Three days later they remember your name, more or less, and search for it. They become a customer, and your report says "Google".

That's podcast advertising in a nutshell. It works on people who can't click. So you can't measure it the way you measure an ad on a screen, and you can still measure it well enough to decide whether to book again. You'll use three simple signals and combine them with care.

We make PulseARR, which tracks where paying Stripe customers first came from. It can see two of the three signals on its own. The third one you'll collect by asking.

## The three signals

| Signal | What it catches | What it misses |
|---|---|---|
| A short web address | People who type it while they remember | Everyone who searches your name |
| A discount code | People who like saving money and recall it at checkout | People who forget, or find a better offer |
| "How did you hear about us?" | People who came by any route | People who skip it or don't remember |

Acast, a large podcast company, says plainly that [codes and web addresses undercount](https://www.acast.com/en/news-and-insights/podcast-attribution-tools-whats-available-and-how-to-choose), since plenty of listeners hear an ad and search for the brand a week later. They sell podcast ads, so you'd expect them to say so, and it fits what we know about how people listen.

There's also a fourth kind. Podscribe, Magellan AI and Spotify Ad Analytics compare the devices that downloaded an episode with the devices that visited your site. Spotify's is free. The others make sense when you're spending enough to justify another tool. For a first test, the three in the table will do.

## Signal 1: an address people can say

The technical name is a vanity URL. It's a short address you read aloud, which then sends people to the page you want:

- **Good:** `yoursite.com/mike`
- **Hard to say:** `yoursite.com/podcast-offer-2027`
- **Hard to spell:** `yoursite.com/entrepreneurial`

Use one for each show. Say it out loud to a friend and ask them to write it down. If they get it wrong, so will listeners.

Then make it forward to a page with tags attached, so your analytics knows who came:

```
yoursite.com/mike  ->  yoursite.com/welcome-mike?utm_source=mike-show&utm_medium=podcast&utm_campaign=mike-show-mar
```

If your site runs on Netlify, that's one line in a file called `_redirects`:

```
/mike  /welcome-mike?utm_source=mike-show&utm_medium=podcast&utm_campaign=mike-show-mar  302
```

The `302` means "temporary", so you can point it somewhere else next year. Most website builders have a redirects page in their settings that does the same.

Ask the show to put the link in the episode notes as well, with the tags on it. Some listeners do look there, and it's the closest you'll get to a click.

## Signal 2: a code

A code such as `MIKE20` is easy to create in Stripe, where it's called a [promotion code](https://docs.stripe.com/billing/subscriptions/coupons). Several codes can share one discount, so every show can have its own code with the same 20% off. Later you can count how many times each was used.

Keep three weaknesses in mind, all pointed out by [Fairing, who make customer surveys](https://fairing.co/blog/podcast-attribution-101):

- Codes get copied to coupon websites, and then strangers use them.
- A customer can enter one code. If they heard you on three shows, only one gets the credit.
- People forget them.

There's a check for the first one. If `MIKE20` suddenly gets used by 30 people months after the episode, search for it online. You may find it on a coupon site, and you can switch it off and give Mike a new one.

The discount is also part of your cost. If 20 customers get 20% off a $50 plan for 3 months, that's 20 × $10 × 3 = $600 that belongs next to the price of the ad.

## Signal 3: one question

Put this on your sign-up form or on the first screen after it:

> How did you first hear about us?

Give people a handful of choices including "A podcast", and when they pick that, a small box asking which one. "Which one" is where the real information is. You'll get wonderful spellings, so read them by hand.

Add it a few weeks *before* your first ad runs. If 2% of new customers already say "podcast", perhaps because a guest mentioned you once, you'd want to know that before giving Mike the credit for them. Our guide to [asking how people heard about you](#how-did-you-hear-about-us-survey) goes into the wording and where to place it.

## Combine them without counting anyone twice

One customer can type the address, use the code *and* answer the question. Add up the three counts and you'd have three customers where there's only one.

So make a list of people, not of signals. Here's a made-up one:

| Customer | Address | Code | Said podcast | Count |
|---|---|---|---|---|
| A | Yes | Yes | Yes | 1 |
| B | No | Yes | No | 1 |
| C | No | No | Yes | 1 |
| D | Yes | No | Yes | 1 |
| E | No | No | Yes | 1 |
| **Total** | **2** | **2** | **4** | **5** |

The signals add up to 8. There are 5 customers. In a spreadsheet, one column does this for you. With the signals in columns B, C and D as 1 or 0, put this in column E:

```
=IF(SUM(B2:D2)>0, 1, 0)
```

Then add up column E.

### Adjust for people who didn't answer

If 60% of new customers answer your question, the others might include podcast listeners as well. Say 4 customers said "podcast" out of 60 who answered, and you had 100 new customers in total. If the quiet 40 are like the rest, then about 4 ÷ 60 × 100 = 6.7 came from podcasts.

That's an estimate, so label it as one. We'd use the 5 from the list as the careful number and something like 7 as the hopeful one.

## Was it worth it?

Here's a full example with invented numbers. You paid $3,000 for three ads on one show.

- Customers from your list: 5. The hopeful number: 7.
- Your plan is $50 a month, you keep 80% after costs, and customers stay about 15 months. So each is worth $50 × 0.8 × 15 = $600.
- Two of them used the code, which cost you 2 × $10 × 3 = $60.

| | Careful | Hopeful |
|---|---|---|
| Customers | 5 | 7 |
| Worth over time | $3,000 | $4,200 |
| Cost, with discounts | $3,060 | $3,060 |
| Result | $60 lost | $1,140 gained |
| ROI | −2% | 37% |

So the answer is "about even, and possibly good". That isn't a clear win, and it's a fair picture. The next step would be another booking with a sharper offer, or a smaller show with a closer match to your customers.

If *both* columns had been negative, stop. If both were positive, book more. Having two columns makes that decision far easier than arguing over one shaky number.

## Look for the bump

Podcast ads often show up as more searches for your name. For each episode, note the day it came out. Then compare the seven days after with your usual week:

- Searches for your brand in Google Search Console
- Visits to your homepage with no source
- New sign-ups in total

A big show can give you a bump you can see. A small one may not rise above the daily wobble, and that doesn't prove it failed.

Be careful about episodes near a launch or a holiday. And remember that people listen late. A share of downloads arrives weeks after an episode, so keep the address working for at least a year. It costs nothing to leave it up.

## Where analytics fits in

PulseARR reads the tags on your short address, so `mike-show` appears as a source with its visitors, new customers and new MRR. MRR is monthly recurring revenue, the money your subscriptions bring in per month. You'd also see how many of them are still paying later, which helps when you compare two shows.

It won't see the person who searched for your name. They'll be under Google, as they would in any tool. The answers from your form stay in your own database, so for now you'd join those by hand.

To compare podcasts with everything else you do, have a look at [how to compare marketing channels](#marketing-channel-performance).

## FAQs

### How many ads should I run before I judge a podcast?

Three in a row on the same show is a reasonable test. Listeners need to hear a name a few times, and the cost of three is a bit more to lose and a lot more to learn from. If a show insists on twelve, ask for a shorter trial.

### Are podcast pixels worth paying for?

Maybe, once you're spending thousands a month across several shows. They match by household or device, so they can find people who never used your code. They also make educated guesses, so use them next to your survey and not in place of it.

### Should the host read the ad?

Many listeners trust a host they know, so it's a popular choice. For tracking there's no difference. Just make sure the host has the address and the code written down, as people do improvise.

### What's a good ROI for podcast advertising?

We'd be wary of published averages, since most come from companies selling podcast ads. Use your own break-even: price of the ad ÷ what a customer is worth. At $600 per customer, a $1,500 booking needs 3 of them, or 2.5 if customers came in halves.

## Set up the address first

If you have an episode coming up, create the short address today and try it on your phone. Then add the question to your sign-up. That's the whole system, and it'll work just as well for a radio ad, a conference talk or a guest spot. To see how a source with its own revenue looks in a report, [wander through the PulseARR demo](https://app.pulsearr.com/demo). Happy listening.
