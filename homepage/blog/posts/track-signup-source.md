---
title: How to Track Where Your Signups Come From
description: Three ways to track the source of every sign-up, from one survey question to a 20-line script that saves the channel with each new account.
publish: 2027-01-22T11:37:00-05:00
---

Someone signed up while you were asleep. Lovely. Now, was it the forum reply you wrote on Tuesday, the blog post from last spring, or a friend of a customer?

The quickest way to find out is to ask them, with one extra question on your sign-up form. The most complete way is to save how each person arrived next to their account, so you can look it up forever. Below are three methods, sorted by effort. You can begin with the first one this morning and add the others as you grow.

## Method 1: ask people (10 minutes)

Add a question to your sign-up form or your welcome screen:

> How did you hear about us?

Leave it as an open text box. People write things like "a guy in my Slack group" or "ChatGPT suggested you and one other tool", and no dropdown would have given you that.

Keep it optional, so it never stops someone from getting in. Then save the answer with the account rather than sending it to an inbox, because you'll want to count the answers later.

Memory has its limits. People often name the last thing they remember, and plenty will write "Google" when they mean "somebody mentioned you and I looked you up". We compare answers and tracking in [survey vs attribution software](#how-did-you-hear-about-us-survey). For a young product, though, this question beats having no information at all.

## Method 2: save the source with the account (an hour or two)

This one needs a little code. When somebody lands on your website for the first time, you write down how they arrived. When they sign up, you store that note in your database.

Put this on every page of your website:

```html
<script>
(function () {
  if (document.cookie.includes("first_visit=")) return
  var q = new URLSearchParams(location.search)
  var from = ""
  try { from = document.referrer ? new URL(document.referrer).hostname : "" } catch (e) {}
  if (from === location.hostname) from = ""
  var first = {
    source: q.get("utm_source") || from || "direct",
    medium: q.get("utm_medium") || "",
    campaign: q.get("utm_campaign") || "",
    page: location.pathname,
    at: new Date().toISOString().slice(0, 10)
  }
  document.cookie = "first_visit=" + encodeURIComponent(JSON.stringify(first)) +
    "; path=/; max-age=7776000; SameSite=Lax; Secure"
})()
</script>
```

In words, it does four things:

1. If there's already a note from an earlier visit, it stops. That's what makes it the *first* visit.
2. It looks for UTM tags, the labels you add to your own links.
3. If there aren't any, it takes the name of the website that sent the person.
4. It keeps the note for 90 days in a cookie on your own domain.

If your product lives on `app.yoursite.com` and your website on `yoursite.com`, add `; domain=yoursite.com` to the cookie so both can read it.

Then, where your server creates the account, read the cookie and save it. In Express with the `cookie-parser` package it looks like this:

```js
let first = {}
try { first = JSON.parse(req.cookies.first_visit || "{}") || {} } catch {}

await db.users.create({
  email,
  first_source: String(first.source || "unknown").slice(0, 100),
  first_medium: String(first.medium || "").slice(0, 100),
  first_campaign: String(first.campaign || "").slice(0, 100),
  first_page: String(first.page || "").slice(0, 300)
})
```

The `slice` and the `try` are there because anyone can edit a cookie in their own browser. Treat what's in it as a note from a stranger, which is what it is.

After a few weeks, one query gives you the answer you came for:

```sql
select first_source, count(*) as signups
from users
where created_at > now() - interval '30 days'
group by first_source
order by signups desc;
```

A word on privacy. In the EU and the UK, you'll often need consent before setting a cookie like this, so run the script after someone accepts. A lawyer can tell you what applies to your visitors.

### Where this falls short

You'll only see sign-ups that happen in the same browser as the first visit. Someone who reads your post on a phone and signs up on a laptop arrives as "direct".

Safari adds a limit of its own. It keeps cookies written by JavaScript for [seven days at most](https://webkit.org/blog/8613/intelligent-tracking-prevention-2-1/), so a Safari user who reads your post and signs up two weeks later looks new. Having your server set the cookie gets around much of that, if this turns out to matter for you.

## Method 3: use an analytics tool (an afternoon)

An analytics tool remembers first visits for you and draws the report. You then need to tell it when somebody signs up, which is usually one line of code.

In Google Analytics, that's an event called [`sign_up`](https://support.google.com/analytics/answer/9267735), which you can mark as a key event. Look for it in the User acquisition report, which is about where new users came from. The Traffic acquisition report [covers returning users as well](https://support.google.com/analytics/answer/12923437), so it answers a different question. It's free, and it's a good fit if you already use it.

A product tool such as PostHog or Mixpanel does this too, and follows people into your app. That suits you if your next question is what new users do there.

We make PulseARR, and we built it for the question that comes right after this one: which of those sign-ups paid? It uses the same first visit, adds the name once a person signs in, and puts new MRR from Stripe beside each source. If sign-ups are all you need to count, one of the free tools above will do nicely.

## Which one should you pick?

| Your situation | Start with |
|---|---|
| Fewer than 30 sign-ups a month | The question, and read every answer |
| A developer, and your own database | The cookie, plus the question |
| Several people need to see the report | An analytics tool, plus the question |
| You pay for ads or sponsorships | A tool that connects to payments |

You'll notice the question never goes away. It catches word of mouth, podcasts and private chats, and no script can see those.

## Once you have sources, clean them up

Your first list will be messier than you hoped: `google.com`, `www.google.com`, `news.ycombinator.com`, `t.co`, `l.facebook.com`. That's normal. Group them with a small table like this one:

| What you'll see | Call it |
|---|---|
| google.com, google.co.uk, bing.com | Search |
| t.co, x.com | X |
| l.facebook.com, lm.facebook.com | Facebook |
| lnkd.in, linkedin.com | LinkedIn |
| chatgpt.com, perplexity.ai | AI search |
| direct | Direct, which really means "no information" |

And tag your own links from now on. A visit from your email newsletter often carries no source at all, so without a tag it's counted as direct. Our guide to [reading a traffic sources report](#website-traffic-sources) goes through what each group includes.

## FAQs

### Can I find out the source of people who already signed up?

Only by asking, since a visit that wasn't recorded can't be rebuilt. A short personal email works surprisingly well with recent sign-ups: "I'm curious, how did you come across us?"

### Should I save the first source or the last one?

Save the first. It tells you how people discover you, which is what most small teams are trying to improve. If you have room for both, store the last one in its own column.

### Why do so many of my sign-ups say "direct"?

Direct means there was no information about where the visit came from. Untagged email links, messaging apps, private browsing and a switch between devices all end up there, next to people who really did type in your address.

### Is a sign-up source the same as attribution?

It's the first half of it. Attribution goes one step further and connects the source to a result you care about, such as a payment.

## Start before you need it

None of this works backwards, so the best day to add it is today, even in its simplest form. Put the question on your form now. The next 20 answers will probably hold at least one surprise.

When you're curious about which sources lead to payments, have a look around the [PulseARR demo](https://app.pulsearr.com/demo), where each sample visitor has a first source and a path you can open.
