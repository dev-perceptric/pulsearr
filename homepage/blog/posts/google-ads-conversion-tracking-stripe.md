---
title: How to Track Google Ads to Stripe Revenue
description: Find out which Google Ads campaigns bring paying Stripe customers. Set up your links, join clicks to subscriptions, and work out the payback in a table.
publish: 2027-02-06T12:07:00-05:00
---

Google Ads says you got 40 conversions last month at $25 each. Stripe says you got 11 new customers, and it can't tell you which of them clicked an ad. To decide whether the $1,000 was well spent, you need the two systems to agree on who's who.

There are two good ways to do that, and they answer different questions. One sends your sales *back to Google*, so its bidding gets smarter. The other brings your campaigns *over to your revenue*, so you can see what each one earned. Many companies end up doing both, and if you're just starting, the second one is easier.

Before we go on, you should know that we make PulseARR, which does the second job for Stripe businesses. It doesn't import what you spend, and you'll see where that leaves you below.

## First, why don't the numbers match?

A conversion in Google Ads is whatever you told it to count. For most software companies that's a sign-up or a trial. So "40 conversions" may mean 40 people who typed in an email address.

On top of that, Google dates a conversion by the click, and Stripe dates a payment by the payment. With a 14-day trial, a click in late January turns into money in February. Comparing one January with the other will always look wrong.

And one person can be counted by more than one ad platform. If someone clicked a Google ad on Monday and a LinkedIn ad on Thursday, both may claim the sale. Stripe only has one customer.

## Step 1: make sure every ad click carries a name

Google adds a code called `gclid` to your links when auto-tagging is on, and [it's on by default for new accounts](https://support.google.com/google-ads/answer/3095550?hl=en). To check, go to **Admin** in Google Ads and look for auto-tagging.

The code is meant for Google. It tells other tools that the visit came from a paid Google ad, and it doesn't tell them which campaign. So add UTM tags too, which are plain labels that any tool can read.

You don't have to edit each ad. Google Ads has a setting called **Final URL suffix** that adds text to the end of every link, and [you can set it for a whole campaign](https://support.google.com/google-ads/answer/9054021?hl=en). Open a campaign's settings and paste this, with your own name at the end:

```
utm_source=google&utm_medium=cpc&utm_campaign=brand-us
```

Do that once per campaign. It's tempting to look for a code that fills in the campaign name by itself. Google's list of automatic values [has the campaign's ID](https://support.google.com/google-ads/answer/6305348?hl=en), a long number, and no name. Typing the name takes ten seconds and is a lot nicer to read in a report.

A few things to keep an eye on:

- Use lower case everywhere. Many tools treat `Brand-US` and `brand-us` as two campaigns.
- Don't rename a campaign's tag halfway through a month.
- Click one of your own ads in preview, and check that both the tags and the `gclid` are still in the address bar after the page loads. Redirects sometimes drop them.

If you use Google Analytics as well, there's no conflict. GA4 reads the `gclid` first and [puts it ahead of your manual tags](https://support.google.com/google-ads/answer/3095550?hl=en).

## Step 2: carry the click to the payment

The visitor is now labelled. Next, that label has to survive until they pay, which could be weeks later.

### The ready-made way

With PulseARR, each new visitor gets a random ID in a cookie on your domain. You pass that ID to Stripe when you create the subscription, and the customer is matched to their first visit. Here's the important part of the checkout code, in JavaScript:

```js
const session = await stripe.checkout.sessions.create({
  mode: "subscription",
  line_items: [{ price: PRICE_ID, quantity: 1 }],
  success_url: "https://yoursite.com/welcome",
  subscription_data: {
    metadata: { pulsearr_visitor_id: req.cookies.pulsearr_visitor_id ?? "" }
  }
})
```

There are fuller versions for several languages in [our guide to Stripe Checkout metadata](#stripe-checkout-metadata). If you don't pass the ID, customers can still be matched by email when they sign in to your app with the same address they use in Stripe.

Ad visitors then show up in a channel called Paid, and you can group by Campaign to see `brand-us` and its friends with new customers and new MRR. MRR is monthly recurring revenue, the amount your subscriptions add up to per month.

### The build-it-yourself way

Store the `gclid` and `utm_campaign` from the first visit in a cookie, save both on the user's record at sign-up, and copy them into the Stripe subscription's metadata. You can then look up paying subscriptions by campaign.

Keep the `gclid` even if you have no plan for it. It's what Google needs in Step 4, and you can't go back for the ones you didn't save.

## Step 3: put spend next to revenue

Here's the gap we mentioned. PulseARR sees campaigns and new MRR. What you spent stays in Google Ads. So once a month you'd copy one column across, which takes about five minutes:

| Campaign | Spend | New customers | New MRR | Cost per customer | Months to pay back |
|---|---|---|---|---|---|
| brand-us | $300 | 6 | $234 | $50 | 1.3 |
| invoicing-software | $1,400 | 7 | $343 | $200 | 4.1 |
| competitor-names | $900 | 2 | $58 | $450 | 15.5 |
| free-template | $400 | 0 | $0 | no customers | never |

The figures are made up. The last two columns are two small divisions:

- **Cost per customer** = spend ÷ new customers
- **Months to pay back** = spend ÷ new MRR

This version uses revenue. For a stricter one, multiply new MRR by your gross margin first, which is the share you keep after hosting, support and fees. At 80%, `invoicing-software` goes from 4.1 months to 5.1. We explain the thinking in [CAC payback period](#cac-payback-period).

### What the table is telling you

`brand-us` looks wonderful, and it deserves a second look. Those people searched for your name. Many would have clicked your normal result for free. You could pause it for two weeks and see whether total sign-ups drop.

`invoicing-software` is the workhorse. If you have money to add, it's the first place to try, a little at a time.

`competitor-names` might be fine in a year, if customers stay that long. Look at how long your usual customer sticks around before deciding.

`free-template` probably has lots of cheap conversions in Google Ads, since templates are easy to give away. Only the revenue column shows the problem.

## Step 4: tell Google who paid (when you're ready)

Everything so far helps *you* decide. You can also help Google decide, by letting it know which clicks became paying customers. Its automatic bidding can then look for more people like them, and fewer who only want a template.

Google calls this importing offline conversions. You give it the `gclid` from the click along with what happened and when. These days [it recommends a version named enhanced conversions for leads](https://support.google.com/google-ads/answer/2998031?hl=en), which also uses a scrambled form of the customer's email address, set up through its Data Manager.

Two things are worth weighing first. It needs enough sales for the bidding to learn from, and with two or three a month there isn't much of a pattern to find. It also means sharing customer data with Google, so look at your privacy policy and the rules where your customers live, and ask a lawyer if you're unsure.

PulseARR doesn't send anything to Google Ads, so for this step you'd use Google's own tools, your developer, or one of the products in our [conversion tracking roundup](#best-conversion-tracking-software).

## Which way should you choose?

| Your situation | A good starting point |
|---|---|
| Spending under about $1,000 a month | Tags, plus the spend table once a month |
| Spending more, with a clear winner and loser | The same, then move budget and check again in 60 days |
| 30 or more new customers a month from ads | Add Step 4, so bidding works toward paying customers |
| Selling through sales calls with long gaps | Offline conversions matter more, as most sales happen off the site |

Those cut-offs are our rules of thumb and not Google's, so bend them to fit.

## FAQs

### Can Stripe connect to Google Ads directly?

Stripe stores labels that you attach, and it doesn't read your ads on its own. Something has to carry the click's details to the payment: your own code, or an analytics tool.

### Why does PulseARR show a paid Google visit with no campaign?

The visit had a `gclid` and no `utm_campaign`. We can tell it was an ad from the first one, and we only know its name from the second. Adding the Final URL suffix from Step 1 fixes it from that day on.

### Should I track sign-ups or payments in Google Ads?

Both, if you can. Sign-ups arrive sooner and in larger numbers, which helps you spot trouble early. Payments tell you whether it was worth it. Judge the budget by payments.

### What if someone clicks an ad but pays months later?

PulseARR keeps the first visit, so the campaign still gets the credit whenever the payment comes. If you built your own cookie, check how long it lasts. Ninety days is a common choice, and your trial and sales cycle should fit inside it.

## Your first 30 minutes

Add the suffix to each running campaign today. It's free, it breaks nothing, and every click from now on will be easier to understand, whichever tool you choose later. Then come back at the end of the month and fill in the table. To see what the revenue half looks like first, [open the PulseARR demo](https://app.pulsearr.com/demo), choose Channels, and group by Campaign.
