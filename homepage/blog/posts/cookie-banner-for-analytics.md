---
title: Do You Need a Cookie Banner for Analytics?
description: Whether analytics needs a cookie banner depends on your visitors, your tool and what you do with the data. A plain guide to the EU, UK and French rules.
publish: 2027-01-27T09:16:00-05:00
---

If you have visitors in the EU and your analytics tool sets cookies, you'll usually need to ask before it does. If your tool sets none, or you're in a country with an exception for simple visitor counts, you may not. That's the short version, and there are enough "it depends" cases that we'll go through them one at a time.

Please read this as general information. We make analytics software and we aren't lawyers. Rules differ between countries and they've been changing, so have a lawyer look at your own setup before you rely on it. Everything here was checked on January 1, 2027.

## Three questions that decide it

**1. Where are your visitors?** The rules follow them, so a company in Texas with customers in Berlin has to think about German rules.

**2. Does the tool store or read anything on their device?** A cookie does. So does local storage, and some other methods that people don't think of as cookies.

**3. What do you do with the data?** Counting visits to a page is treated more gently than recognizing a person and connecting them to other records.

| Your situation | Banner likely? |
|---|---|
| EU visitors, GA4 or another tool with cookies | Yes |
| EU visitors, a tool that stores nothing on the device | Often no, but check your country and the tool |
| French visitors, a tool set up to meet the French exemption | Possibly not, if you meet every condition |
| UK visitors, plain statistics only | Possibly not for consent, but you must still inform people and let them opt out |
| You match visitors to customers or to ads | Yes, in Europe and the UK |
| No visitors from places with such rules | Depends on local law |

## The EU rule in plain words

The rule comes from a 2002 law called the ePrivacy Directive. [Article 5(3)](https://eur-lex.europa.eu/eli/dir/2002/58/2009-12-19/eng) says you need consent to store information on someone's device, or to read what's already there. There are two exceptions: when it's needed to send a message over a network, and when it's strictly necessary for a service the person asked for.

A cookie that keeps items in a shopping cart is strictly necessary. An analytics cookie helps *you*, and the visitor didn't ask for it, so it generally doesn't qualify.

Two details are often missed.

**It doesn't matter that the cookie is your own.** First-party cookies are covered too.

**It isn't only about cookies.** In its [2024 guidelines](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-22023-technical-scope-art-53-eprivacy-directive_en), the board of European privacy regulators said the rule can also apply to local storage, tracking pixels, tracked links and, in some cases, tracking by IP address. So "we don't use cookies" is a good start, and it doesn't finish the question.

GDPR is a separate law that applies on top whenever you handle personal data.

## Exceptions for simple statistics

### France

The French regulator, CNIL, lets some audience measurement run without consent. Its [conditions](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience) are strict. The tool may only measure your own audience, only for you, and only produce anonymous statistics. You can't combine the data with other records or let the provider use it for its own purposes. CNIL also recommends limits on time: 13 months for the cookie and 25 months for the data.

Some tools can be set up this way. It's the setup that counts, so installing one of them isn't enough by itself.

### The United Kingdom

UK law changed in early 2026. There's now an exception for statistics about how a website is used. According to [a summary by the law firm Brodies](https://brodies.com/insights/ip-technology-and-data/storage-and-access-technologies-ico-publishes-updated-guidance-on-the-use-of-cookies-and-other-tracking-technologies/) of the regulator's guidance, the focus has to be on "how" people use a site and not on "who" they are.

It also isn't a free pass. You still need to explain clearly what you use and give people an easy way to opt out. So you may still have a notice, just a gentler one.

### What may change in the EU

In November 2025, the European Commission proposed simpler cookie rules, including an exception for measuring your own audience. The EU countries agreed on their version in October 2026, and the European Parliament still has to settle on its own. So nothing has changed yet. Law firm Heuking [expects banners to remain necessary](https://www.heuking.de/en/news-events/newsletter-articles/detail/cookie-consent-under-the-digital-omnibus-planned-changes-and-technical-implementation.html) even after a deal.

## What about the United States?

There isn't one national cookie law. Several states have privacy laws, and they mostly focus on telling people what you collect and letting them opt out of having it sold or shared. Which ones apply can depend on your size. If you have a lot of US visitors, this is a good question for your lawyer.

## What each type of tool means for you

**Google Analytics 4.** It sets first-party cookies. Google's own policy also requires you to [get consent where the law asks for it](https://www.google.com/about/company/user-consent-policy/), for visitors from the European Economic Area, the UK and Switzerland. Expect to need a banner there.

**Cookieless tools.** Plausible, Fathom, Simple Analytics and others don't store anything on the device. Each explains on its website why it believes you don't need a banner. Read that page and show it to your lawyer. We explain the methods in [what cookieless tracking is](#cookieless-tracking).

**PulseARR and similar revenue tools.** We make PulseARR, and we do set cookies. They remember a browser for up to a year so that a paying customer can be matched with their first visit. That's recognizing a person and joining them to a Stripe record. We wouldn't count on any of the exceptions above, so plan to ask for consent in the EU and the UK.

**Ad pixels.** These need consent in Europe, with very little debate.

## If you need a banner, do it properly

A banner that's there and doesn't work is a common problem. These are the parts to get right.

- **Nothing loads before the yes.** Open your site in a private window and look at the cookies before you click anything. If the analytics cookie is already there, the banner is only decoration.
- **Saying no is as easy as saying yes.** Put both buttons on the first screen, in the same size.
- **Separate the purposes.** Someone may be fine with statistics and not with ads.
- **People can change their mind.** A small link in the footer does the job.
- **Plain words.** "We'd like to count visits to improve this site" is better than a paragraph about legitimate partners.
- **Keep a record** of when somebody agreed and to what.

Most tools can wait for the answer. In GA4 it's called consent mode. In PulseARR you add `data-consent="wait"` to the script, and call this when the visitor agrees:

```js
pulsearr("consent");
```

If they change their mind, `pulsearr("revoke")` stops the script and deletes its cookies.

## What a banner does to your numbers

Everyone who says no, or ignores the banner, is missing or only partly counted. In one comparison, Orbit Media found Google Analytics missed about 11% of traffic on sites without a banner and [about 20% on sites with one](https://www.orbitmedia.com/blog/inaccurate-google-analytics-traffic-sources/). On its own site the loss was above half while the banner was showing.

You can estimate yours. Say you have 5,000 visits a month from Europe and 5,000 from elsewhere, and you only show the banner in Europe. If 45% of Europeans agree, you'd see 2,250 of them, along with the other 5,000. In total that's 7,250 out of 10,000. Your report would also make Europe look like 31% of your audience, when it's really half.

Keep that in mind before you decide that a country "isn't working". And please don't try to win the numbers back with a tricky banner. It annoys people, and regulators look for exactly that.

## Three sensible setups

**The simple site.** A cookieless analytics tool, a clear privacy page, and a lawyer's confirmation that you can go without a banner. It suits blogs, small businesses and many early startups. You'll find options in our list of [cookieless tools](#best-cookieless-analytics-tools).

**The advertiser.** GA4 and ad pixels behind a proper banner. You accept that some visitors are missing.

**The subscription business.** Cookie-based revenue tracking for those who agree, plus an optional "How did you hear about us?" at sign-up for everybody. The question needs no cookie, and it covers the people who said no.

## FAQs

### Do I need a cookie banner for Google Analytics?

For visitors in the EU, in nearly all cases. It sets cookies that aren't strictly necessary. Elsewhere it depends on local law.

### Does a small website need one?

The EU rule has no exception for size. A small site can often avoid the question by choosing a tool that stores nothing on the device.

### Is a notice without buttons enough?

Not where consent is required. "By using this site you agree to cookies" doesn't give people a choice. In the UK, a notice with an opt-out may be enough for plain statistics.

### Do I need a privacy policy if I have no banner?

Usually yes. Most privacy laws ask you to say what you collect and why, whatever tool you use.

## Your first step

Open your website in a private window and, before you click on anything, look at which cookies are already there. In Chrome it's under **Application** in the developer tools. Write the list down and take it to your lawyer, as it's the first thing they'll ask about. If you're considering PulseARR, [look at the demo](https://app.pulsearr.com/demo) before you decide whether its cookies are worth it for you.
