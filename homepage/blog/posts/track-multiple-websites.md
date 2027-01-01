---
title: How to Track Several Websites in One Place
description: Track multiple websites without mixing up your numbers. Pick the right setup for subdomains, separate products or client sites, with costs and steps.
publish: 2027-02-24T10:16:00-05:00
---

Maybe it's a main product, two side projects and a blog on its own domain. Maybe it's six client sites. Either way, you're tired of signing in to five accounts on a Monday to find out that nothing much happened.

You can track them all in one place by adding each website to a single workspace in your analytics tool, with its own script or key, and switching between them from one menu. That part is easy. The choice that matters is which sites belong *together*, because once visitors and revenue are mixed, they're hard to pull apart.

## First, sort your websites into three groups

| Your situation | Best setup |
|---|---|
| Parts of one business: yoursite.com, app.yoursite.com, blog.yoursite.com | One website in your tool, one script on all of them |
| Separate products that you own: toolone.com, tooltwo.com | One workspace, one entry per website |
| Websites that belong to other people, such as clients | A separate workspace or account for each owner |

Let's go through them, because each has a catch.

### Subdomains of one business

Your website, blog and app usually share visitors. Someone reads the blog, looks at pricing and signs in to the app, all in the same week. If you set those up as three websites, you'll have three strangers instead of one customer, and the blog will never get credit for the sale.

So treat them as one. Most tools can follow a person across subdomains, because a cookie set for `yoursite.com` can be read on `blog.yoursite.com` as well. Use the same script everywhere, and look at the pages report to see each part.

### Separate products you own

Different products on different domains have different visitors, so give each its own entry. Blending a game with an invoicing app gives you an average that describes neither.

What you gain from keeping them in one workspace is the overview. You can see them all with one sign-in, and compare them using the same definitions.

### Client websites

Here, ownership matters more than convenience. A client may want to sign in, take their data elsewhere, or leave you one day. If ten clients share one workspace, anyone you invite may be able to see all ten. Give each client their own space, even though it takes longer to set up.

## What happens when someone visits two of your domains?

This surprises many people. If a visitor goes from `toolone.com` to `tooltwo.com`, they'll be counted as two different people, even in the same workspace.

The reason is how cookies work. A browser only shares a first-party cookie within one domain and its subdomains. The ID from the first site isn't visible on the second. That's a privacy feature, and it's a good one.

Google Analytics has a way around it, called [cross-domain measurement](https://support.google.com/analytics/answer/10071811), which passes an ID in the links between domains that you list. It makes sense if your checkout or your docs live on a second domain. For two separate products, you don't need it.

If you send people from one product to the other, tag the link instead: `tooltwo.com/?utm_source=toolone&utm_medium=referral`. Then the second site shows you exactly how many came across. Our [UTM guide](#utm-parameters) has naming rules that work well for this.

## One Stripe account, or several?

If you sell subscriptions, this decides how clean your revenue numbers will be. People usually have one of these:

**One Stripe account for everything.** It's simple for your bookkeeper. Your total is right, and to split it by product you need to know which website each customer came from, or which Stripe product they bought.

**One Stripe account per product.** Revenue is separate from the start, which helps if you might sell one of them someday. Your overall total then needs adding up, and if the accounts use different currencies, converting too.

Either can work. If you're starting a new product and think you may sell it or bring in a partner, a separate account now will save a painful afternoon later.

## What it costs

Price differences get big once you have more than one site, because tools count in different ways. These were checked between December 29, 2026 and January 1, 2027, and they're monthly prices:

| Tool | Websites included | Price |
|---|---|---|
| Google Analytics | One property per website, up to [2,000 in an account](https://support.google.com/analytics/answer/9304153) | Free |
| Simple Analytics, free plan | 5, with the last 30 days of data | Free |
| [Fathom](https://usefathom.com/pricing) | 50 | $15 for 100,000 page views |
| [Plausible](https://plausible.io/#pricing) Growth | Up to 3 | $14 for 10,000 page views |
| [Umami](https://umami.is/pricing) Pro | Up to 20 | $20 for 1 million events |
| [PulseARR](https://pulsearr.com/pricing/) Analytics | Up to 20 | $9 for 10,000 events, $19 for 100,000 |
| [DataFast](https://datafa.st/) Growth | 30 | $19 for 10,000 events, $39 for 100,000 |

The traffic limit is shared by all your websites. Five sites with 15,000 page views each come to 75,000, so they'd fit in a 100,000 plan. Add up your own before you compare.

If you only need visitor counts for a pile of small sites, Fathom is hard to beat on value. For client work with reports to send, our guide to [analytics tools for agencies](#analytics-for-agencies) goes further.

## Doing it in PulseARR

PulseARR is our product. It suits you if your websites sell subscriptions through Stripe and you'd like revenue beside the traffic of each. Here's how the pieces fit:

1. **Add each website in Settings.** A paid workspace can have up to 20, and the free plan has one. Each gets its own key inside the script.
2. **Put each script on its own site.** Use the same one on all subdomains, and they'll count as one website.
3. **Connect Stripe,** with read-only access. You can connect more than one Stripe account to a workspace. Amounts in other currencies are converted at that day's rate.
4. **Switch with the website menu** at the top of the Overview, Channels and other reports. Choose "All websites" for the total or one site to see only that one.

When you pick one website, Channels shows only customers who were first seen there. That's how a single Stripe account gets split by product without any extra work from you. Customers nobody saw arrive, such as those from before you added the script, appear as "Unknown" in the overall view.

Two things to know before you choose it. Your 30-day revenue goal and your subscription metrics cover the whole workspace, so if you need a separate MRR report for each product, create a workspace per product. And there are no client reports, so for agency work we'd look at the other tools first. We'd also give each client their own workspace, since everyone in a workspace can see all of its data.

## A Monday view for several sites

With everything in one place, try this short routine. It takes about ten minutes for five websites.

| Website | Visitors vs last week | New customers | Anything odd? | Do something? |
|---|---|---|---|---|
| Main product | +4% | 6 | No | No |
| Side project A | -31% | 0 | A post stopped ranking | Yes, refresh it |
| Side project B | +2% | 1 | No | No |
| Blog on its own domain | +60% | none expected | A forum link | Say thanks there |

(These numbers are made up.) The last column is the useful one. If you write "no" in every row for two months, that site can run on its own, and you can stop checking it weekly.

A good rule is to set a threshold in advance. For small sites, changes under about 20% are usually noise, so you can skip them without feeling guilty.

## Common slips

- **The same script on two different sites.** Their visitors blend together, and some tools will ignore the second domain altogether.
- **Forgetting the staging site.** Your own testing can show up as traffic. Check that your tool leaves out addresses such as localhost and preview links.
- **Different goal names.** If one site calls it `signup` and another `sign_up`, you can't compare them. Keep one list of names for all your sites.
- **Adding every domain you own.** A parked page with four visitors a month doesn't need a report.

## FAQs

### Can I use one Google Analytics account for multiple websites?

Yes. Create a separate property for each website inside the same account. Google suggests a separate account when a site belongs to a different business.

### Should a blog on another domain be tracked separately?

If it's for the same business, moving it to your main domain, such as yoursite.com/blog, is the best fix. Visitors then stay one person from article to payment. If that's not possible, track it as its own website and tag every link to your product.

### How do I see combined traffic for all my websites?

Use a tool with an "all websites" view. Keep in mind that someone who visits two of your domains counts twice in that total.

### Can one script track several websites?

Within one domain and its subdomains, yes. For separate domains, give each its own script or key, so that the numbers stay apart.

## Draw the map first

Before you install anything, list your websites, and write next to each who owns it, whose visitors it shares, and where its money goes. Ten minutes with that list will tell you how many workspaces you need.

When you're ready for a closer look at how channels and revenue appear for a site, the [PulseARR demo](https://app.pulsearr.com/demo) is open, and [how to choose an analytics tool](#how-to-choose-web-analytics-tool) can help you weigh the others.
