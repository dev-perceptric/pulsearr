---
title: GA4 Attribution Models Explained
description: GA4 has three attribution models left. See what each one does with the same sale, what Google removed in 2023, and how to choose and change yours.
publish: 2027-03-01T12:36:00-05:00
---

Somebody sees your ad on Tuesday, finds you on Google on Friday, and signs up from your newsletter the week after. Which one gets the credit? An attribution model is the rule that decides.

GA4 currently offers three of them: **data-driven**, which is the default, **paid and organic last click**, and **Google paid channels last click**. If you remember more, your memory's fine. First click, linear, time decay and position-based were all there until Google [removed them in November 2023](https://support.google.com/analytics/answer/10596866).

## The three models you can use today

### Data-driven

GA4 compares the paths of people who converted with those of people who didn't, and splits the credit by how much each visit seemed to help. One sale might give 0.5 to search, 0.3 to email and 0.2 to an ad.

It's the most thoughtful of the three, and the hardest to check. Google doesn't show you the sums behind a particular sale. So if your boss asks why email got 0.3, the best answer you'll have is "the model decided".

### Paid and organic last click

All of the credit goes to the last visit before the sale, with one exception: a direct visit is skipped, unless there's nothing else.

You can explain it in a sentence, and that's worth a lot. It tends to favor whatever people do right before they buy, such as searching for your name.

### Google paid channels last click

If there was a Google Ads click on the path, the last one gets everything. If not, it falls back to the model above. It's useful for comparing GA4 with your Google Ads account. We wouldn't use it to judge your marketing as a whole, because it favors one company's ads by design.

## The same sale under each model

Here's how the two last-click rules handle four paths. The logic is from Google's own examples, and each row is a single sale.

| Path to the sale | Paid and organic last click | Google paid last click |
|---|---|---|
| Display ad > Social > Google Ads search > Organic search | Organic search | Google Ads search |
| Google Ads search > Email > Direct | Email | Google Ads search |
| Social > Referral | Referral | Referral |
| Direct > Direct | Direct | Direct |

We left data-driven out of the table on purpose. Its answer depends on your own data, so any number we printed would be invented.

Look at row 2. The person typed your address at the end, and Direct still gets nothing. This is the rule people are most surprised by, and it explains why Direct often looks smaller in a sales report than in a traffic report.

## What Google removed, and why it matters for SaaS

{{chart:models}}

That chart shows how different rules split one $100 sale. Several of those rules are the kind GA4 no longer offers.

For a software company, **first click** is the one you may miss. It gives the credit to the visit that introduced you, which is the natural way to ask "how do people discover us?" When someone takes five weeks to decide, the last click is often your newsletter or your own brand name on Google. Neither of those found the customer.

There's a good workaround. The **User acquisition** report files each person under the channel that first brought them, and [it never changes afterwards](https://support.google.com/analytics/answer/11080067). Open **Reports > Acquisition > User acquisition** and look at key events there. It's very close to first click, and it's free.

If you want to understand the older rules better, we compare them all in our guide to [marketing attribution models](#marketing-attribution-models).

## Three reports, three rules

This causes more confusion than the models themselves. The setting you choose **doesn't apply everywhere**.

| Column name starts with | Rule it follows | Does your setting change it? |
|---|---|---|
| "First user" | The channel of their first visit | No |
| "Session" | The last source that wasn't direct | No |
| No prefix, such as plain "Source" | The model you picked | Yes |

So you could switch your property from data-driven to last click, open Traffic acquisition, and see nothing change. That report uses session columns. Google confirms that the setting [only affects the ones without a prefix](https://support.google.com/analytics/answer/10597962), which you'll find mostly in the Advertising section and in explorations.

It also means two of your reports can disagree about the same sale without either being wrong. When you share a number, name the report it came from.

## Compare models before you change anything

1. Open **Advertising** in the left menu, then **Attribution**, then **Attribution models**.
2. Pick one key event, such as your sign-up.
3. Choose data-driven on one side and paid and organic last click on the other.
4. Look at the column that shows the change in percent.

Here's a made-up result for 100 sign-ups:

| Channel | Last click | Data-driven | Change |
|---|---|---|---|
| Organic search | 48 | 41 | -15% |
| Email | 22 | 15 | -32% |
| Organic social | 10 | 19 | +90% |
| Paid search | 20 | 25 | +25% |

Social gets nearly twice the credit under data-driven. That suggests people meet this company on social and sign up later through something else. If you'd been about to stop posting because "social doesn't convert", this table is a reason to think again.

If the two columns are almost the same, your customers probably decide in one or two visits. In that case the model hardly matters, and you can spend your time elsewhere.

## Change the model and the window

You need the Marketer role or higher.

1. Go to **Admin**. Under **Data display**, choose **Events**.
2. Open **Attribution settings**.
3. Choose a **reporting attribution model**. This changes your past reports as well as future ones, and you can change it back.
4. Choose a **lookback window**, which is how far back GA4 looks for visits to credit. The default is [90 days for most key events](https://support.google.com/analytics/answer/10597962), and you can pick 30 or 60. For first visits it's 30 days, or 7.

Unlike the model, a new window only counts from the day you set it.

Keep 90 days if you sell software. Many business customers take longer than a month, and a short window would leave out the visit that started it all.

Give fresh numbers some time, too. GA4 may shift credit around [for up to 12 days](https://support.google.com/analytics/answer/11198161) after a sale, so last week's figures can still move.

## Which model should you choose?

- **You run several paid campaigns:** keep data-driven. It notices ads that help early on.
- **You need a number that everybody understands:** use paid and organic last click.
- **You're checking against Google Ads:** use Google paid channels last click, and only for that check.
- **You want to know how customers find you:** use the User acquisition report, whatever the model.
- **You get fewer than about 30 conversions a month:** any model will swing around. Look at a full quarter, and ask new customers how they heard about you.

Whichever you pick, stay with it for at least a quarter. Switching back and forth makes it impossible to tell whether your marketing changed or your ruler did.

## What no GA4 model can tell you

All three split up the credit for a conversion. They can't tell you whether the customer is still around in month six. If a channel brings 50 sign-ups and most of them leave, every model will call it a success.

For that, the subscription has to be part of the picture. In PulseARR, which we make for SaaS teams on Stripe, each customer stays tied to their first visit, and you can see new and churned MRR (monthly recurring revenue) by channel. It uses first touch only. If you need credit split between many visits, GA4 does it for free, and there are [tools built for multi-touch](#best-multi-touch-attribution-tools) that go further.

## FAQs

### What is the default attribution model in GA4?

Data-driven attribution. It applies unless somebody has changed it in the attribution settings.

### Does GA4 still have first-click attribution?

Not as a model. "First user" columns and the User acquisition report give you a close equivalent.

### How much data does data-driven attribution need?

Google doesn't ask for a minimum before you can select it. With only a few conversions, we'd treat the decimals as a rough guess.

### Why do GA4 and Google Ads show different conversions?

They may use different models and windows, and they date a conversion differently. Google Ads uses the day of the click, while GA4 uses the day of the conversion.

## Spend ten minutes in the comparison report

Open Attribution models, compare last click with data-driven, and look for the channel with the biggest change. That's where your idea of what works is most likely to be wrong. Then, if you'd like to see first-touch credit carried all the way to paying customers, [browse the sample account](https://app.pulsearr.com/demo) and compare the order of the channels.
