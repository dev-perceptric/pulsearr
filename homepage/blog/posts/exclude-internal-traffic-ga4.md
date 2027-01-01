---
title: How to Exclude Your Own Visits From Analytics
description: Stop counting yourself. Set up the GA4 internal traffic filter step by step, handle home and mobile visits, and see simpler ways to leave your team out.
publish: 2027-02-23T15:59:00-05:00
---

On a young website, you may be your own biggest fan. Five people on a team who each open the site ten times a day make about 1,000 visits a month. If you have 3,000 real visits, a quarter of your report is you.

It isn't only the total that suffers. You visit the pricing page a lot, you never buy, and you usually arrive directly. So your conversion rate looks worse than it is, and [Direct](#direct-traffic) looks bigger.

In GA4 you fix this in two parts: first you tell it which visits are yours, then you switch on a filter that drops them. It takes about ten minutes, plus a day of waiting. The catch is that GA4 recognizes you by your internet address, so it works better for an office than for a remote team. We'll cover both.

## Set up the GA4 filter

You need the Editor role on the property.

### Part 1: Tell GA4 which visits are yours

1. Open **Admin**. Under **Data collection and modification**, click **Data streams**, then your website.
2. Scroll down and click **Configure tag settings**.
3. Click **Show more**, then **Define internal traffic**.
4. Click **Create** and give the rule a name, such as "Office".
5. Leave **traffic_type** as `internal`.
6. Click **What's my IP address?** to find yours. An IP address is the number your internet connection uses online.
7. Choose **IP address equals** and paste it in. Then click **Create**.

You can add several conditions if you have more than one office. For a range of addresses, choose the option for CIDR notation, which is a short way to write a range. Your internet provider or IT person can tell you the right one.

This part doesn't remove anything. It only adds a label.

### Part 2: Turn on the filter

1. Back in **Admin**, under **Data collection and modification**, click **Data filters**.
2. GA4 may already have a filter called "Internal Traffic". Open it. If not, click **Create Filter** and choose **Internal Traffic**.
3. Make sure it's set to **Exclude**, with `internal` as the value.
4. Leave it on **Testing** for now, and save.

**Testing** is a safe middle step. Your visits are still counted, and they carry a mark so you can check the rule. It matters, because once a filter is **Active**, the visits it removes are [gone for good](https://support.google.com/analytics/answer/10108813). If you typed the wrong address, you'd be throwing away somebody else's visits.

### Part 3: Check it, then go live

Google says a filter takes [24 to 36 hours](https://support.google.com/analytics/answer/10108813) to start working. Visit your site a few times, and the next day:

1. Open **Explore** and start a **Free form** report.
2. Put **Test data filter name** and **Event name** in Rows.
3. Use **Event count** as the value.

If you see your filter's name with a believable number of events, it works. Go back to **Data filters**, open it, and change it to **Active**.

Keep two things in mind. The filter only works from now on, so your old visits stay in old reports. Write the date down, as you'll see a small drop that isn't a real one. Also, these filters don't work for [people using a mobile app](https://support.google.com/analytics/answer/10104470).

## Where the IP method falls short

Google built this for offices with a fixed address. Many of us don't work that way anymore.

| Situation | Does the IP filter work? |
|---|---|
| Office with a fixed address | Yes |
| Home internet | Until your provider changes the address, and you won't be told |
| Phone on mobile data | No, as the address changes constantly |
| Cafe or coworking space | It works, and it also hides everyone else there |
| Company VPN | Yes, if all your traffic goes through it |

If home addresses change every few weeks, the filter goes stale without any warning. You could check it monthly. Or use one of these instead.

## Better options for remote teams

### Mark your own browser

Instead of asking "where is this visit from?", you can ask "is this one of our browsers?" A tiny script can remember the answer.

Put this on your site **above** the Google tag:

```html
<script>
  const params = new URLSearchParams(location.search);
  if (params.get("team") === "yes") localStorage.setItem("team", "1");
  if (params.get("team") === "no") localStorage.removeItem("team");
</script>
```

Then, in your Google tag, use it to set the same label that the filter looks for:

```js
gtag("config", "G-XXXXXXX",
  localStorage.getItem("team") ? { traffic_type: "internal" } : {});
```

Everyone on the team opens `yoursite.com/?team=yes` once in each browser they use. The filter from part 2 then removes them wherever they are. The downside is that clearing the browser's data removes the mark, and Safari may delete it after [7 days without a visit](https://webkit.org/tracking-prevention/).

### Block analytics in your own browser

Google has an [opt-out add-on](https://support.google.com/analytics/answer/181881) that stops a browser from sending anything to Google Analytics. An ad blocker can do nearly the same. It's quick, and it covers every site you visit. But you'd have to install it on each computer, and it won't help on your phone.

One warning: you'll also stop seeing your own test visits, so turn it off when you check whether tracking works.

### Keep test sites out

Your own visits to a staging site or `localhost` count too, if the tag is there. GA4 has hostname filters for this. You can set one to include only your real domain, and anything else is left out. It's also handy against copies of your site that other people put online.

## The one-click way in PulseARR

PulseARR is our own analytics tool for SaaS teams on Stripe. We wanted this job to be short, so here's how it goes.

In **Settings**, on the website page, press **Leave out my visits** beside your site. Your website opens, a small note in the corner confirms it, and that browser isn't counted from then on. The note has a button to undo it.

You can do it without signing in as well. Add `?pulsearr=ignore` to any page of your site, and send that link to the whole team. `?pulsearr=count` turns counting back on.

It follows the browser, so it works at home, in a cafe and on mobile data. To be fair about its limits: each person has to open the link once in every browser they use, phone included, and it's forgotten if they clear their cookies. Safari can also drop it after a week without a visit. `localhost` is left out automatically.

Several other tools do something similar, so look for "exclude my visits" in the settings of whichever one you use.

## How to tell whether it's working

Here's a simple test for any tool. Open your site in a private window on your phone, with Wi-Fi off. That visit should be counted, since nothing marks it as yours. Then open the site in your usual browser. That one shouldn't be.

If both appear, the exclusion isn't working. If neither does, you may be hiding real people too, and you'll want to look at that right away.

## Don't forget the other insiders

You aren't the only one who visits without ever planning to buy:

- **Contractors and agencies** often check your pages every day. Send them the link as well.
- **Your own customers** open your website to sign in. They're real visitors, but they can drown out new ones. If your sign-in page lives on the same site, look at *new* visitors when you judge marketing.
- **Uptime monitors and test scripts** can load pages every few minutes. Most don't run analytics, but it's worth a look at visits with zero seconds of engagement.

Once your team is out of the numbers, your sign-up rate finally means something, and you can compare it with [SaaS conversion benchmarks](#saas-conversion-rate-benchmarks).

## FAQs

### Can I remove my past visits from GA4?

No. A filter only works going forward. For older dates, you could build a report that leaves out your city, if few real visitors come from there.

### Does private browsing hide my visits?

No. Most analytics tools still count a private window, and they usually see it as a brand new visitor. So it can make the problem slightly worse.

### How many filters can I have in GA4?

Up to 10 for each property. One internal filter with several addresses in it is usually plenty.

### Will excluding my IP affect Google Ads?

It doesn't stop your ads from showing to you. Google Ads has its own setting for excluding addresses from a campaign, and that's separate from analytics.

## Send one message to your team

Whichever way you pick, it only works when everybody does it. So write one short message with the link or the steps, and add it to your checklist for new people. Want to see what the finished setup looks like first? You can [open the demo](https://app.pulsearr.com/demo) without an account, and your visit won't upset anyone's numbers.
