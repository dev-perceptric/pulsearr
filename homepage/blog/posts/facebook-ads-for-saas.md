---
title: How to Track Meta Ads to Paying SaaS Customers
description: Match Facebook and Instagram ads to Stripe customers. Get the exact URL parameters to paste, a monthly spend table, and help with numbers that disagree.
publish: 2027-02-25T09:26:00-05:00
---

Meta can bring a software company a $6 sign-up and no customers at all. It can also bring a $60 sign-up who stays for three years. Ads Manager shows you the $6 and the $60, and it usually can't show you the three years.

So if you run Facebook ads for a SaaS, the job is to follow each click past the sign-up, into the subscription, and then compare it with what you spent. Here's how to set that up in under an hour, with the text to paste.

We should mention that PulseARR, which we make, shows campaigns next to subscription revenue from Stripe. It doesn't read your ad spend. That number stays with Meta, and we'll put the two together by hand.

## What you can trust each tool to know

| Question | Ads Manager | Your billing | Something that joins them |
|---|---|---|---|
| What did I spend? | Yes | No | Copy it in |
| How many people clicked? | Yes | No | Visitors, close to clicks |
| Who signed up? | If you've set up the Pixel or Conversions API | Only if they paid | Yes |
| Who paid, and how much each month? | Only if you send it | Yes | Yes |
| Who canceled later? | No | Yes | Yes |

The Pixel is a small script from Meta that reports what happens on your website. The Conversions API sends similar information from your server. Both help Meta find more people like the ones who convert, and it's a good idea to have at least one of them running.

They don't answer the revenue question by themselves, though, for two reasons. Meta decides for itself which sales to claim, and it can count people who saw an ad without clicking. Also, it's measuring for its own platform. If someone clicked a Google ad on Monday and your Instagram ad on Friday, both platforms may take the credit for one customer.

## Step 1: name your ads properly

When somebody clicks an ad on Facebook, your website gets a visit with very little attached. Meta adds a code called `fbclid`, which means something to Meta and nothing to you. To see the campaign, you need UTM tags.

In Ads Manager, open an ad and scroll to **Tracking**. There's a field called **URL parameters**. Paste this:

```
utm_source=facebook&utm_medium=paid&utm_campaign=trial-founders-feb
```

Type your own campaign name at the end. Meta adds the text to your link, and [if the same tag is already in your link, this one replaces it](https://www.facebook.com/business/help/1016122818401732).

Meta can also fill in names for you. Its documentation gives [`{{ad.name}}` as an example](https://developers.facebook.com/documentation/ads-commerce/instagram/ads-api/guides/url-tags-for-tracking), which turns into the name of the ad when somebody sees it. There's one trap. Meta remembers the name from when you first published. If you rename the ad later, the tag keeps the old name.

Automatic names are also only as tidy as you are. "New Traffic Campaign, Copy 3" will show up in your report exactly like that.

### Which name goes where?

Different tools read different tags. Google Analytics reads all five. PulseARR reads source, medium and campaign, and doesn't keep `utm_content` or `utm_term`. So if you'd like to compare individual ads in PulseARR, put the ad's name inside the campaign:

```
utm_source=facebook&utm_medium=paid&utm_campaign=founders-feb_{{ad.name}}
```

With ads named `video-a` and `photo-b`, you'd get `founders-feb_video-a` and `founders-feb_photo-b`. Keep this for when you have enough customers to compare. Splitting 6 customers between 9 ads teaches you nothing.

### Don't be surprised by tags you didn't add

Since January 2024, Meta says some ads may [get a few tags automatically](https://www.facebook.com/business/help/1016122818401732), including a source of Facebook or Instagram and a medium of "paid". It says "may", so we wouldn't count on it. Put in your own, then click your ad's preview and check the address bar.

## Step 2: keep the name until they pay

The visitor might sign up today and pay in two weeks. Something has to remember the campaign in between.

**If you have a developer and a quiet afternoon,** store the first `utm_campaign` in a cookie, save it on the user when they register, and add it to the Stripe subscription as metadata, which is a private label. We have [working examples of the Stripe part](#stripe-checkout-metadata).

**If you'd rather have it done,** PulseARR keeps the first visit and joins it to the Stripe customer. Ads with `utm_medium=paid` go into the Paid channel, apart from your free Facebook posts. Without that tag, a click from an ad and a click from your page both look like "Facebook", and we'd have no way of telling them apart. So that one tag does a lot of work.

People also switch devices, and Instagram makes that common. They see your ad on a phone at night, then sign up on a work laptop. That second visit looks brand new, and the ad loses credit. [Cross-device tracking](#cross-device-tracking) explains what can and can't be done about it. For now, treat the customers you *can* match as the lowest the true number could be.

## Step 3: fill in one table a month

Take spend from Ads Manager. Take customers and new MRR from your billing side. MRR means monthly recurring revenue, or what your subscriptions bring in each month. These figures are made up:

| Campaign | Spend | Sign-ups | Cost per sign-up | New customers | Cost per customer | New MRR |
|---|---|---|---|---|---|---|
| founders-feb | $1,200 | 60 | $20 | 6 | $200 | $294 |
| free-checklist | $600 | 100 | $6 | 1 | $600 | $29 |
| retargeting | $300 | 25 | $12 | 5 | $60 | $195 |
| competitor-video | $900 | 15 | $60 | 5 | $180 | $395 |

If you stopped at cost per sign-up, you'd put your money into `free-checklist` and cut `competitor-video`. Go two columns further and it's the other way round. The checklist people wanted a checklist.

`competitor-video` brings customers worth $79 a month each, against $49 for `founders-feb`. It pays back in $900 ÷ $395 = 2.3 months, and `founders-feb` takes $1,200 ÷ $294 = 4.1.

And `retargeting` needs a pinch of salt. It shows ads to people who have already visited you. Some would have come back anyway. If your report gives credit to the first visit, as ours does, people who were first brought by Google stay with Google, which keeps retargeting from looking better than it is. The 5 customers above would be people whose *first* recorded visit came through that ad.

## Why Meta says 20 and you can only find 9

It's the most common worry, so here's how to work through it. Go down the list in order:

1. **Are you counting the same thing?** Meta's 20 might be sign-ups, and your 9 might be payments.
2. **Is Meta including views?** In Ads Manager you can choose which attribution settings to see. Compare "click only" with your own number. It'll be closer.
3. **Is it the same date?** Meta puts a result on the day of the ad. Stripe puts it on the day of the payment.
4. **Did some visits lose their label?** Blocked scripts, declined cookies and switched devices all reduce *your* number.
5. **Were some customers new to Meta and not to you?** Someone who first came from a podcast and later clicked an ad is Meta's customer in one report, and the podcast's in the other.

After all that, the truth is usually between the two. A practical way to use them: let Meta's number tell you which *ads* are doing better than others, and let your own number decide the *budget*.

### A test that settles arguments

If you spend enough for it to matter, pause all Meta ads for two weeks, or in one country only. Watch your total new customers from every source. If they fall by 8, Meta was bringing about 8, whatever anybody's dashboard said. Choose two ordinary weeks with no launches or holidays. It costs you some sales, and it's the closest thing to a straight answer.

## How much should you spend before deciding?

Decide how many customers you'd need to see to believe the result. Five is a fair minimum. Then multiply by the most you'd pay for one.

Say a customer is worth $600 to you over time and you'd like to keep two-thirds of that. You can pay up to $200 each. Five customers × $200 = $1,000. So $1,000 is your test budget, and if you reach it with one customer, you've got your answer. If you've reached it with seven, add a little more next month.

Spread that across one or two campaigns. Ten campaigns with $100 each would leave you guessing ten times.

## FAQs

### Are Facebook ads good for B2B SaaS?

They can be, if your buyers are ordinary people who also scroll in the evening: shop owners, designers, coaches, founders. They're harder when you need a rare job title at a large company, where LinkedIn lets you aim more precisely at a higher price per click.

### Do I still need the Meta Pixel if I use UTM tags?

They help different people. The tags help you see what happened, and the Pixel helps Meta show your ads to better matches. Running both is normal. In many countries the Pixel needs a visitor's consent first, so check what applies to you.

### Can I see Instagram and Facebook separately?

Yes, by using `utm_source=instagram` for ads that only run on Instagram. If one ad runs on both, a fixed tag will put everything under one name. Ads Manager can break results down by placement for you.

### Why do Facebook visitors show up as a strange browser?

Links often open inside the Facebook or Instagram app, which has a small browser of its own. Cookies there are separate from the person's normal browser. So if they come back later in Chrome or Safari, they look like a new visitor.

## Do this before your next ad goes live

Paste the parameters, click the preview, and check that your campaign name is in the address bar. It's five minutes, and it can't be added later for clicks you've already paid for. In a month, fill in the table and see whether your cheapest sign-up is your best one. If you'd like the right-hand columns to fill themselves, [PulseARR starts free](https://pulsearr.com/pricing/), and its demo even has a pretend Facebook campaign to look through.
