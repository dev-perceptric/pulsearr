---
title: UTM Parameters: A Simple Guide With Naming Rules
description: Learn what each UTM parameter does, then copy a naming table, a spreadsheet formula and a check that keep your campaign reports clean from day one.
publish: 2027-01-17T19:56:00-05:00
---

UTM parameters are short labels you add to the end of a link so your analytics tool knows where a click came from. This link has three:

`https://yoursite.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=2027-01-launch`

The page opens exactly as it would without them. Behind the scenes, your report now says "email, from the newsletter, January launch" where it might have said "direct".

Making one takes a few seconds. Keeping fifty of them consistent is the part that goes wrong, so after the basics you'll find a naming table to copy, a formula that builds links for you, and a check that catches mistakes before they go out.

## The five tags

| Tag | Think of it as | Example | Use it |
|---|---|---|---|
| `utm_source` | Who sent them | newsletter, linkedin, google | Always |
| `utm_medium` | How they got here | email, social, cpc | Always |
| `utm_campaign` | Why you made the link | 2027-01-launch | Always |
| `utm_content` | Which link or version | top-button, blue-ad | When you compare two |
| `utm_term` | Which paid keyword | shift-planner | For search ads |

Google's own advice is to [always use the first three](https://support.google.com/analytics/answer/10917952). If you leave one out, you can end up with "(not set)" in its place.

The difference between source and medium trips up nearly everyone at first. A good way to remember it: the source is a name you could write on an envelope, and the medium is the kind of mail it is. LinkedIn is a source. A LinkedIn post is `social`, and a LinkedIn ad is `cpc`.

## The naming table to copy

Agree on this once, share it with everyone who makes links, and add to it only when something truly doesn't fit.

| Where the link goes | utm_source | utm_medium | utm_campaign |
|---|---|---|---|
| Your newsletter | newsletter | email | 2027-01-issue-14 |
| Automatic emails, such as a welcome | onboarding | email | welcome-day-1 |
| Email signature | signature | email | always-on |
| LinkedIn post or profile | linkedin | social | 2027-01-launch |
| X post or profile | x | social | 2027-01-launch |
| Reddit comment or post | reddit | social | community |
| Google ads | google | cpc | us-shift-planner |
| LinkedIn or Meta ads | linkedin or facebook | cpc | 2027-01-managers |
| Someone else's newsletter you paid for | name-of-newsletter | cpc | 2027-01-sponsor |
| Podcast show notes | name-of-podcast | referral | episode-88 |
| Partner's website | name-of-partner | referral | partner-page |
| Affiliate links | name-of-affiliate | affiliate | affiliate-program |
| PDF, slides or a QR code | name-of-document | offline | trade-show-berlin |

Notice how few mediums there are. Most people need only six or so. That's deliberate, since the medium is what reports group by, and a short list keeps the groups meaningful.

If you use Google Analytics, there's an extra reason to stick to these words. It sorts visits into channels [by matching the medium](https://support.google.com/analytics/answer/9756891). `email`, `social`, `affiliate` and `referral` each have their own channel, and anything starting with `cp` or `paid` counts as advertising. A medium it doesn't know, such as `offline` above, can land in "Unassigned". It's still in your data, and you'd find it by looking at the source instead.

## Six rules that prevent most of the mess

**1. Lowercase, always.** Google Analytics treats `Newsletter` and `newsletter` as two sources, and so do many other tools. Nobody should have to remember which one you used in March.

**2. Hyphens between words.** Spaces turn into `%20`, and a mix of `spring_sale` and `spring-sale` gives you two rows.

**3. Put the date first in campaign names.** `2027-01-launch` sorts neatly and still makes sense in a year. `new-launch` won't.

**4. Say what it is, and leave out what the other tags say.** `2027-01-launch-linkedin-post` repeats the source and the medium. Then you can't look at the whole launch in one row, which was the reason to name it.

**5. Keep personal details out.** Never put an email address or a name in a tag. Links get shared, and Google [forbids it](https://support.google.com/analytics/answer/6366371) in campaign tags.

**6. Don't tag links inside your own website.** A tag on your homepage banner replaces the information about where the visitor really came from. To see which button people press, use an event or a goal.

## Let a spreadsheet build your links

A small sheet is better than making links by hand, because it keeps the rules for you. Use these columns: A for the page, B for the source, C for the medium, D for the campaign. Then put this in E2:

```
=A2 & IF(ISNUMBER(SEARCH("?", A2)), "&", "?")
  & "utm_source=" & SUBSTITUTE(LOWER(TRIM(B2)), " ", "-")
  & "&utm_medium=" & SUBSTITUTE(LOWER(TRIM(C2)), " ", "-")
  & "&utm_campaign=" & SUBSTITUTE(LOWER(TRIM(D2)), " ", "-")
```

It works in Google Sheets and Excel. It makes everything lowercase, removes stray spaces, swaps the rest for hyphens, and uses `&` when the address already has a question mark in it.

Turn column C into a dropdown with your approved mediums, and the most common mistake becomes impossible to make. In Google Sheets, that's under **Data**, then **Data validation**.

To check links that somebody else made, add this in Google Sheets. It shows FALSE when a tag breaks the rules:

```
=REGEXMATCH(B2, "^[a-z0-9]+(-[a-z0-9]+)*$")
```

One limit to know about: if a page address has a `#` in it, such as `/pricing#teams`, the tags have to go before the `#`. Otherwise your analytics tool may never see them.

## Cleaning up names you already have

Most of us arrive at a naming table a year too late. You can't change what's been recorded, but you can read it properly. Make a second table that translates old names, and use it whenever you build a report:

| Recorded as | Read it as |
|---|---|
| Newsletter, news-letter, NL | newsletter |
| fb, Facebook, facebook.com, meta | facebook |
| twitter, t.co, X | x |
| Email, e-mail, mail | email |
| CPC, ppc, paid, ads | cpc |

Here's why it's worth doing. In a made-up report, `newsletter` brought 4 customers, `Newsletter` 3 and `NL` 2. Each of those rows looks small. Together they're 9 customers, which could easily make the newsletter your best channel.

## Where tags help, and where they don't

Tag links in places that don't tell the browser where a click came from, or where you want more detail: emails, apps, ads, documents, QR codes, sponsorships.

You don't need them for ordinary links from other websites or for visits from Google search. Your analytics tool can see those already. You also can't tag what you don't control, so a friend pasting your plain address into a chat will show up as [direct traffic](#direct-traffic).

And a tag only describes the click. To know whether those people became customers, the click has to be connected to a payment, which is a separate step we cover in [connecting Stripe to your channels](#stripe-revenue-attribution).

## How PulseARR reads your tags

We make PulseARR, so here's exactly what it does with them. It keeps `utm_source`, `utm_medium` and `utm_campaign`, along with the shorter `ref`, `source` and `via`. It recognizes common names, so `twitter` and `x` are counted as the same place, and so are `fb` and `facebook`. You then see new MRR, the monthly recurring revenue from new customers, beside each campaign.

It doesn't keep `utm_content` or `utm_term`. If you want to compare two versions of an ad in PulseARR, put the version in the campaign name, or use the ad platform's own report for that question.

If you need a tool that builds, shortens and stores links for a team, our list of [UTM tracking tools](#best-utm-tracking-tools) covers several.

## FAQs

### What does UTM stand for?

Urchin Tracking Module. Urchin was a web analytics product that Google bought and turned into Google Analytics, and the name stayed on the tags.

### Do UTM parameters affect SEO?

Not if you use them as intended, on links from outside your website. Make sure your pages have a canonical tag, which tells search engines the clean address is the main one. Most website builders add it for you.

### Are UTM parameters case sensitive?

In Google Analytics, yes. `utm_source=Google` and `utm_source=google` appear as two sources. Lowercase everywhere is the easiest protection.

### Can visitors see UTM parameters?

Yes, they're in the address bar. That's another reason to keep them neutral. `utm_campaign=win-back-cheap-customers` isn't something you'd like a customer to read.

### Do UTM tags need cookie consent?

The tags are only text in a link. What usually needs consent is the cookie your analytics tool sets afterwards to remember the visitor. The rules vary by country, so check what applies to you.

## Make your first five links

Copy the naming table into a sheet, delete the rows you don't need, and make links for the next five things you plan to share. Then change your email signature and your social profiles, since those links keep working for you for years.

A month from now, open the campaign report. If you'd like to see one with revenue beside every campaign today, there's a filled-in example in [our demo](https://app.pulsearr.com/demo).
