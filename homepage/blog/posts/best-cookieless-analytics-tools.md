---
title: 8 Best Cookieless Analytics Tools in 2027
description: Compare 8 cookieless analytics tools by how they count visitors, what they can't tell you, and price, with a plain look at cookie banners.
publish: 2027-01-09T18:51:00-05:00
---

A good cookieless analytics tool lets you see your traffic without leaving anything on your visitors' devices. You can learn which pages people read and where they came from, and the people themselves stay strangers. For many websites that's all the detail they ever needed.

There is a trade, though, and it's a fair one to know about before you switch. Without a cookie, a tool can't easily recognize someone who comes back next week. So some familiar numbers, like returning visitors, become blurry or vanish.

These 8 tools each handle that in their own way. We've read how every one of them counts people, because that's the part that shapes your reports, and it's rarely on the pricing page.

PulseARR is our own product. It isn't on this list because it uses first-party cookies, and take our one mention of it with a grain of salt. Prices and features come from each company's own website, checked on December 29, 2026. Nothing here is legal advice, so please check the rules for your own site with someone qualified.

## What is cookieless analytics?

A cookie is a small note a website saves in your browser. Analytics tools have often used one to store an ID, so that when you return, the tool reads the note and knows it's you.

Cookieless tools skip the note. They use one of two methods instead.

### Method 1: a code that changes

Every time your browser asks for a page, it sends some basic details, including your IP address (your connection's address on the internet) and which browser you use. The tool mixes those with a random value, called a salt, and gets a scrambled code known as a hash.

If you open a second page that afternoon, the same mix gives the same code, so you're counted once. Then the salt changes, usually at midnight, and tomorrow you'll get a different code. Plausible, Fathom, Pirsch and Swetrix all work roughly like this. Umami does too, though its salt lasts a month.

### Method 2: looking at where the page view came from

When you click from one page to another, your browser usually says which page you were on. If that page belongs to a different website, a new visit has begun. If it belongs to the same website, the visit is continuing.

This method never needs to know who you are. Simple Analytics and Cloudflare use it, and it means they count visits instead of people.

## What do you give up?

Here's an example. Maria finds your site through a newsletter on Monday, comes back on Wednesday, and buys on Friday by typing your address.

| Question | With a cookie | With a daily code |
|---|---|---|
| How many people came this week? | 1 | 3 |
| Was Maria a returning visitor? | Yes | The tool can't tell |
| What led to the sale? | The newsletter, if the tool looks back that far | A direct visit |
| How many page views were there? | The same | The same |

So page views, top pages and daily visitors hold up well. Weekly and monthly visitor totals tend to run high, and credit for a sale usually goes to the last visit.

If most people act on their first visit, you'll barely notice. If they take weeks to decide, as they often do with software, it's a real gap.

## Does cookieless mean no cookie banner?

Often it helps, and it isn't a promise. Several tools here say you don't need a banner for them. Others are more careful. Fathom's own [compliance page](https://usefathom.com/legal/compliance) says that being cookie-free doesn't automatically take you outside the rules on reading information from a device, and Matomo says much the same.

It depends on the country, on how you set the tool up, and on what else runs on your site. One embedded video or ad pixel may need a banner even if your analytics doesn't. So it's worth looking at the whole site before you take the banner down.

## 8 best cookieless analytics tools in 2027

Prices are the lowest monthly price for a paid plan, billed monthly.

| Tool | Best for | Free option | Paid plans start at |
|---|---|---|---|
| Plausible | Clear reports, hosted in the EU | 30-day trial | $9 for 10,000 pageviews |
| Simple Analytics | The strictest approach to privacy | 5 websites, 30 days of history | $20 for 100,000 pageviews |
| Fathom | Many websites on one plan | 7-day trial | $15 for 100,000 pageviews |
| Pirsch | A low price and server-side tracking | 30-day trial | $6 for 10,000 page views |
| Cloudflare Web Analytics | Free basics on up to 10 sites | Free | No paid plan |
| Umami | Deeper reports on a free plan | 100,000 events a month | $20 for 1 million events |
| Swetrix | Traffic plus errors and page speed | 14-day trial, or self-host | $19 for 100,000 events |
| Matomo | Teams that want cookies as a switch | Free if you host it | $26 for 50,000 hits |

### 1. Plausible

**Best for:** Clear reports, hosted in the EU
**Pricing:** From $9 a month, with a 30-day free trial
**Website:** [plausible.io](https://plausible.io/)

![Plausible's own traffic, which it shares in a public dashboard](images/plausible.webp)

Plausible explains itself better than almost anyone. Its [data policy](https://plausible.io/data-policy) lists every detail it stores with an example of each, and prints the exact formula for its visitor code. The salt is replaced and deleted every 24 hours, and neither IP addresses nor full browser details are saved.

Visitor data stays in the EU on servers owned by European companies, which can make the conversation with a privacy officer a lot shorter.

Here are Plausible's main features:

- One-page dashboard with goals and custom events (Starter)
- Scroll depth and time on page, without setup (Starter)
- Email and Slack reports (Starter)
- Shared links and embedded dashboards (Growth)
- Funnels, user journeys and ecommerce revenue (Business)

A couple of things to weigh up:

- Funnels have to be finished on the same day, since tomorrow the same person looks new.
- Starter is for one website.

Overall, Plausible is the one we'd show a friend who wants something private and easy to explain.

#### Plausible pricing

- **Starter:** $9 a month
- **Growth:** $14 a month
- **Business:** $19 a month

These are for up to 10,000 pageviews a month. See [Plausible's pricing](https://plausible.io/#pricing).

### 2. Simple Analytics

**Best for:** The strictest approach to privacy
**Pricing:** Free plan available, paid from $20 a month
**Website:** [simpleanalytics.com](https://www.simpleanalytics.com/)

![Simple Analytics shares its own stats in public](images/simple-analytics.webp)

Simple Analytics goes a step further than the rest. It doesn't make a visitor code at all, and it drops the IP address from every request. Even the country comes from your device's time zone.

Because of that, it's upfront that it [counts visits and not people](https://docs.simpleanalytics.com/explained/unique-visits). If someone arrives from Google in the morning and from a newsletter at night, that's two visits. You lose a little detail and gain a very easy answer when somebody asks what you store about them.

Here are Simple Analytics' main features:

- One-page dashboard with visits, pages and sources (Free)
- Up to 5 websites (Free)
- Events and goals (Simple)
- 3 years of history (Simple)
- Notes on your charts, for launches and campaigns (Simple)

A few things to weigh up:

- There's no city or region report, since a time zone only points to a country.
- By default it leaves out visitors who have Do Not Track turned on.
- The paid plan includes one user, and each extra person is $20 a month.

Overall, pick it if you'd like the shortest possible answer to the question "what do you know about your visitors?"

#### Simple Analytics pricing

- **Free:** 5 websites and 30 days of history, with a small badge on your site
- **Simple:** $20 a month for 100,000 pageviews and 10 websites
- **Enterprise:** custom

See [Simple Analytics' pricing](https://www.simpleanalytics.com/pricing).

### 3. Fathom Analytics

**Best for:** Many websites on one plan
**Pricing:** From $15 a month, with a 7-day free trial
**Website:** [usefathom.com](https://usefathom.com/)

![Fathom's public demo dashboard](images/fathom.webp)

Fathom uses a daily code like Plausible's, and it has an extra step for European visitors. Their visits are made anonymous on servers in the EU before anything is sent to the US, where the reports are stored. The company has a nice [illustrated walk-through](https://usefathom.com/data) of the whole trip.

We also like how carefully it talks about the law. It tells you plainly that a private tool doesn't make every website compliant by itself.

Here are Fathom's main features, all of them on every plan:

- A live one-screen dashboard
- Up to 50 websites and unlimited team members
- Events, with a money value if you want one
- Filters for detected bots
- Google Search Console connection

A few things to weigh up:

- If your organization needs all data to stay in the EU, the storage in the US may rule it out.
- For visits it flags as bots, Fathom keeps separate records that include an IP address.
- You'll need a card to start the trial.

Overall, Fathom is great for agencies who want one private tool across every client.

#### Fathom pricing

- **100,000 pageviews:** $15 a month
- **200,000 pageviews:** $25 a month
- **500,000 pageviews:** $45 a month

See [Fathom's pricing](https://usefathom.com/pricing).

### 4. Pirsch

**Best for:** A low price and server-side tracking
**Pricing:** From $6 a month, with a 30-day free trial
**Website:** [pirsch.io](https://pirsch.io/)

![Pirsch's public dashboard for its own website](images/pirsch.webp)

Pirsch comes from a company in Germany, and its data is hosted there too. It has the lowest starting price for a paid plan on this list, and even that plan covers 50 websites and keeps your data without a time limit.

It has a helpful option for developers as well. Instead of a script in the browser, your own server can report each page view. That's called server-side tracking, and it means a visitor's ad blocker has nothing to block.

Here are Pirsch's main features:

- Dashboard with events and goals (Standard)
- Unlimited team members (Standard)
- Google Analytics import (Standard)
- Funnels and A/B testing (Plus)
- Your own domain, colors and logo (Plus)

A couple of things to weigh up:

- Custom events count toward your monthly limit, along with a tenth of its session updates.
- If you go over, Pirsch collects data for five more days and limits your access until you upgrade or the month resets.

Overall, Pirsch gives you a lot for $6, and it's well worth the trial if you have several small sites.

#### Pirsch pricing

- **Standard:** $6 a month
- **Plus:** $12 a month
- **Enterprise:** custom

Prices are before tax, for up to 10,000 page views a month. See [Pirsch's pricing](https://pirsch.io/pricing).

### 5. Cloudflare Web Analytics

**Best for:** Free basics on up to 10 sites
**Pricing:** Free
**Website:** [cloudflare.com/web-analytics](https://www.cloudflare.com/web-analytics/)

![The Cloudflare Web Analytics page](images/cloudflare-web-analytics.webp)

Cloudflare helps websites load quickly and stay online, and it gives this tool away. You need a free Cloudflare account and one line of code. Your site doesn't have to use Cloudflare for anything else.

It keeps nothing in the browser and says it doesn't fingerprint visitors, which means building an ID from details about their device. A visit is any page view that began on another website or with a typed address.

Here are Cloudflare Web Analytics' main features, all of them free:

- Page views, visits, top pages, referring sites and countries
- Page speed as real visitors experience it, including Core Web Vitals
- Filters for looking closer at a busy day
- A setting that leaves out visitors in the EU, for sites that run through Cloudflare

A few things to weigh up:

- Goals and funnels aren't among the features it lists, so think of it as a counter with speed reports.
- Cloudflare says some ad blockers stop its script.
- You can add up to 10 sites that don't run through Cloudflare.

Overall, it's hard to argue with free. It's a fine choice for a hobby site, or a way to get used to cookieless numbers before you pay for more.

#### Cloudflare Web Analytics pricing

It's free. The [limits page](https://developers.cloudflare.com/web-analytics/limits/) has the details.

### 6. Umami

**Best for:** Deeper reports on a free plan
**Pricing:** Free plan available, paid from $20 a month
**Website:** [umami.is](https://umami.is/)

![Umami's overview, as shown on its homepage](images/umami.webp)

Umami's code normally lasts longer than the others. Its salt changes once a month instead of once a day, so a person who returns within the same month can still be recognized. That makes journeys and retention reports more useful.

It's a slightly less strict approach, and Umami says itself that the code isn't a guarantee of complete anonymity. If you'd like something tighter, you can set it to change daily.

Here are Umami's main features:

- Funnels, journeys, goals and retention (Hobby)
- Revenue and attribution reports (Hobby)
- 2 years of data and up to 20 websites (Pro)
- Session replays and heatmaps (Business)

A few things to weigh up:

- The free plan covers one website and 6 months of data.
- People who share a network and use the same browser can be counted as one person.
- Longer-lasting codes may matter to your privacy adviser, so mention the monthly setting.

Overall, Umami is the best fit here if you want cookieless reports that go beyond counting pages.

#### Umami pricing

- **Hobby:** free for 100,000 events a month
- **Pro:** $20 a month
- **Business:** $200 a month

See [Umami's pricing](https://umami.is/pricing).

### 7. Swetrix

**Best for:** Traffic plus errors and page speed
**Pricing:** From $19 a month, or free to host yourself
**Website:** [swetrix.com](https://swetrix.com/)

![Swetrix's web analytics features, as shown on its homepage](images/swetrix.webp)

Swetrix is a cookieless traffic tool that also keeps an eye on the health of your site. If a button stops working in one browser, the error shows up beside the traffic it affected.

It's open source, so the privacy claims can be checked by anyone who reads code.

Here are Swetrix's main features:

- Traffic, campaigns, events and goals (Standard)
- Funnels and session timelines (Standard)
- Error tracking and page speed (Standard)
- 10 websites and 10 team members (Standard)
- Session replays, feature flags and A/B tests (Plus)

A few things to weigh up:

- Visits use a code that changes daily, and user profiles use one that lasts a month. The [data policy](https://swetrix.com/data-policy) explains both.
- Session replays record what someone does on the page. They don't need a cookie, and they still deserve a careful look from a privacy point of view.
- The trial needs a payment method.

Overall, Swetrix is a good match for a small product team that wants fewer tools and no cookies.

#### Swetrix pricing

- **Standard:** $19 a month
- **Plus:** $39 a month

These are for 100,000 events a month, with 17% off if you pay yearly. See [Swetrix's pricing](https://swetrix.com/pricing).

### 8. Matomo

**Best for:** Teams that want cookies as a switch
**Pricing:** Free to host yourself, or from $26 a month in the cloud
**Website:** [matomo.org](https://matomo.org/)

![The Matomo live demo](images/matomo.webp)

Matomo uses cookies out of the box, and you can turn them off for all your sites or just one. You can also wait: run without cookies at first, then turn them on for the visitors who agree.

That flexibility suits larger organizations with different rules in different countries. Matomo also has a clear page on [which reports suffer without cookies](https://matomo.org/faq/general/faq_156/), and we'd recommend it to anyone who's thinking about switching, whatever tool they use.

Here are Matomo's main features on its cloud plan:

- Goals, funnels and ecommerce reports
- Heatmaps and session recordings, with monthly limits
- A/B testing and form reports
- Google Analytics import
- Data kept in Germany

A few things to weigh up:

- Cookies are on until you switch them off, so make that the first thing you do.
- Without them, multi-channel attribution and cohort reports show no data, and returning visitors become less accurate.
- A few essential cookies may still appear, such as one that protects the opt-out form.

Overall, choose Matomo if you need a full suite today and would like the freedom to change your mind about cookies.

#### Matomo pricing

- **On-Premise:** free core software that you host
- **Cloud:** $26 a month before tax for 50,000 hits

See [Matomo's pricing](https://matomo.org/pricing/).

## How each tool counts, side by side

| Tool | How it recognizes a visitor | How long that lasts |
|---|---|---|
| Plausible | Code from IP address and browser | A day |
| Fathom | Code from IP address and browser | A day |
| Pirsch | Code from IP address and browser | A day |
| Umami | Code from IP address and browser | A month, unless you change it |
| Simple Analytics | It doesn't | Each visit stands alone |
| Cloudflare | It doesn't | Each visit stands alone |
| Swetrix | Code from IP address and browser | A day for visits, a month for user profiles |
| Matomo, cookies off | IP address and other details | Matomo calls the result less accurate |

## How to choose

- **You need the simplest privacy story:** Simple Analytics.
- **Data has to stay in the EU:** Plausible, Pirsch or Matomo.
- **You have no budget:** Cloudflare for basics, Umami for more depth.
- **You manage lots of sites:** Pirsch or Fathom.
- **You want full reports for people who say yes:** Matomo, with cookies turned on after consent.

It's worth saying that cookies aren't always the wrong choice. If you need to know which visit led to a sale three weeks later, something has to remember that visit. PulseARR, our own tool, uses first-party cookies for that reason, and its script can wait until a visitor agrees. Some teams run a cookieless counter for everyone and a tool like that for people who accept.

## FAQs

### Is cookieless analytics accurate?

For page views and daily visitors, yes, it's close enough to make decisions with. Monthly visitor totals are the weak spot, because one person who visits on five days may be counted five times.

### Is cookieless tracking the same as fingerprinting?

They're related. Fingerprinting builds an ID from details about your device, often to follow you across websites for a long time. The tools here that use a code limit it to one website and replace it regularly. Pirsch uses the word fingerprint for its own daily code, so the label matters less than how long the code lasts.

### Can Google Analytics work without cookies?

Google has settings for visitors who don't consent, and that's a topic of its own. If you're thinking of moving away, our list of [Google Analytics alternatives](#best-google-analytics-alternatives) covers more choices.

### Can I track conversions without cookies?

Yes. Goals such as sign-ups and purchases work well when they happen in the same visit. When someone converts days later, the credit usually goes to that last visit.

### Do cookieless tools get past ad blockers?

Some blockers stop them too. Several of these companies have guides for serving the script from your own domain, and Pirsch can count from your server. If you'd rather keep everything on your own machine, see our list of [self-hosted analytics tools](#best-self-hosted-analytics-tools).

## Where to go from here

Before you change anything, make a list of what your website saves in a visitor's browser today. Fathom has a free cookie checker, and your browser's developer tools can show you as well. You may find old scripts you'd forgotten, and removing those is progress already.

Then try one tool from this list for two weeks next to what you have now. Your visitors probably won't notice the change, and there's something nice about looking after people who'll never know you did.
