---
title: Which Pages Do Paying Customers Read First?
description: Content attribution shows which first pages bring paying customers. Learn to rank pages by new MRR, read the results and choose what to write next.
publish: 2027-02-17T08:22:00-05:00
---

Your most-read article and your best-selling article are probably two different pages. To find the second one, take every new customer, look up the first page they ever opened on your website, and add up what those customers now pay you per month. Sort by that total, and you have a list you can act on.

That practice is called content attribution: giving pages credit for the customers they bring. It's a small change from sorting by traffic, and it tends to reorder the list quite a bit.

## What it looks like

These four pages come from the demo account of PulseARR. (We make PulseARR, and the demo is a pretend company with sample data.) New MRR is the monthly recurring revenue from customers who started paying in the period.

| First page | Visitors | New MRR | New MRR per visitor |
|---|---|---|---|
| /compare/acme-vs-spreadsheets | 962 | $1,786 | $1.86 |
| / (the homepage) | 6,980 | $1,424 | $0.20 |
| /blog/plan-a-week-in-ten-minutes | 1,509 | $443 | $0.29 |
| /pricing | 937 | $346 | $0.37 |

One comparison page beats the homepage with a seventh of the visitors. If this were your company, you'd have a clear idea for next month: who else do people compare us with?

You wouldn't have learned that from a traffic report, where the comparison page sits in third place and looks unremarkable.

## First page, or any page they read?

There are two fair ways to give a page credit, and they answer different questions.

**The first page** is where someone arrived on their very first visit. It tells you which pages attract future customers. Each customer has only one, so the totals add up neatly.

**Any page read before paying** tells you which pages help people decide. Your pricing page will be near the top, because nearly every buyer looks at it. One customer counts for every page they saw, so these totals can't be added together.

| You want to know | Look at |
|---|---|
| What should we write to get discovered? | First page |
| What reassures people who are already interested? | Any page before paying |
| Is this help article worth keeping up to date? | Any page before paying |
| Which posts deserve a better call to action? | Both, side by side |

Begin with first pages. Discovery is the harder problem for most young companies, and it's where a new article can change something.

## How to find your first pages

### With a spreadsheet

If you already [save how people arrived](#track-signup-source) with each account, you have the first page too. Export your paying customers, add the first page to each row, and make a pivot table with the sum of monthly revenue.

With under 15 customers a month, that's all you need.

### With Google Analytics

GA4 has a **Landing page** report, which shows [the first page of each session](https://support.google.com/analytics/answer/9143382). A session is a single visit, so that's a slightly different thing. A customer who discovered you through an article and came back later straight to the pricing page has two landing pages, and the second one gets the credit for what they do on that visit.

It also needs to know about the payment, so a developer has to send it an event with the amount. It's workable, and it's free. Our guide to [tracking SaaS revenue in GA4](#ga4-revenue-tracking) goes through it.

### With an analytics tool that reads your payments

This is the easiest to keep going, because nobody has to prepare anything. In PulseARR, open **Channels** and group by **First page**. You'll see visitors, new customers, new MRR and churned MRR for each one. The **Behavior** page covers the other question, with the new MRR of everyone who saw a page before paying. It goes back 90 days.

## Four kinds of pages you'll find

Once your list is sorted, each page tends to fall into one of these groups.

**Quiet sellers** have modest traffic and strong revenue. Comparison pages, "how to move from X" guides and posts about a narrow problem often land here. These are your patterns to repeat.

**Crowd pleasers** have lots of traffic and little revenue. They may still help you in other ways, such as earning links. Try adding a clear path to a related quiet seller, since the readers are already there.

**Front doors** are your homepage and pricing page. People who land there often heard about you somewhere else, so the page gets credit for work that was done elsewhere. Don't read too much into them.

**Sleepers** have hardly any visitors and one or two customers. It's too soon to say. If a page brought two customers from 60 visitors, it's worth a mention in your newsletter to see if the pattern holds.

## Make more pages like the good ones

A quiet seller only helps you once you work out *why* it sells. Take your best one and answer these five questions about it:

1. **Who is it for?** Look at the actual customers it brought. Are they the same size, or in the same trade?
2. **What had just happened to them?** People who read "X vs spreadsheets" have usually just been let down by a spreadsheet.
3. **What did they search for or ask?** Search Console shows the phrases that brought people from Google.
4. **How soon does the page mention your product?** Many good sellers do it early and plainly.
5. **Where does it send people next?** Follow the links yourself, as a reader would.

Then write down the pattern in one sentence. For our sample company, it might be: "People who've outgrown a spreadsheet and are comparing it with a proper tool."

From that sentence, the next ideas almost write themselves:

- The same page for a different starting point, such as a whiteboard, paper forms or a shared calendar
- The same page for one trade, such as bakeries or clinics
- A step-by-step guide to moving your data across
- A plain answer to the worry that comes up most, such as how long the move takes

Four pages from one proven pattern are a safer bet than four unrelated ideas from a keyword tool.

## Mistakes that are easy to make

**Judging a page too early.** An article usually needs a few months to be found in search, and its readers need time to decide. Give a new page at least one quarter.

**Trusting a page with two customers.** If one of them had chosen someone else, the page would have lost half its score. Look for five or more before you build a plan on it, or look at a whole group of similar pages together.

**Forgetting who sent them.** A page that gets 300 visitors from a friendly newsletter may do well because of the newsletter. Check the sources for a page before you praise the writing.

**Deleting the low earners.** A page that sells nothing can still answer support questions or win you links. If it takes no upkeep, it can stay.

## What about customers who never read an article?

You'll have plenty, and they're fine. Some arrive on the homepage after a recommendation. Others show up as unknown because their first visit happened on another device or before you started tracking.

What matters is the pages you *can* see and how they compare with each other. If half your customers have no known first page, the order of the rest still tells you something useful. To turn that into money spent and money earned, continue with [measuring content marketing ROI](#content-marketing-roi).

## FAQs

### What is content attribution?

It's the practice of connecting results, such as sign-ups or revenue, to the pages people read. The simplest version credits the first page a customer ever opened.

### How do I know which blog posts generate customers?

Record the first page of every visitor, connect it to the account they create, and compare it with who pays. An analytics tool can do that for you, or a developer can save the page in a cookie and store it at sign-up.

### Why does my homepage bring in so many customers?

Because people who already know your name start there. They may have heard about you from a podcast, a friend or an article they read on their phone. Ask new customers how they found you, and you'll see what's behind it.

### Should every article lead to a sale?

No. Some articles build trust, help existing customers or earn links from other sites. It's healthy to know which job each one has, so you don't judge a help article by its sales.

## One page to look at today

Find the first page of your most recent customer, and read it from top to bottom as if you'd never seen it. Ask yourself what you'd click next. People who pay you started there, so even a small improvement is well placed.

You can also [open the demo](https://app.pulsearr.com/demo) and look at the first pages of the sample company, to see which patterns you can spot.
