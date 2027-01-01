---
title: How to Track ChatGPT as a Channel in GA4
description: See ChatGPT traffic in GA4 with the built-in AI Assistant channel, a custom channel group, and a regex you can copy that also covers older visits.
publish: 2027-02-11T10:02:00-05:00
---

GA4 already has a channel for this. Since May 13, 2026, visits from ChatGPT, Gemini, Claude and similar tools have been filed under **AI Assistant**, with no setup. Open **Reports > Acquisition > Traffic acquisition** and look for that row.

So why read on? The built-in channel has three gaps. It lumps every assistant together, it can't help much with visits from before it existed, and Google decides which tools are on the list. A custom channel group fixes all three, and it takes about ten minutes. There's a regex below that you can copy.

## First, look at what you already have

In Traffic acquisition, type `ai-assistant` into the search box above the table. That's the medium GA4 gives these visits when the site that sent them [is on Google's list of assistants](https://support.google.com/analytics/answer/9756891).

Then change the first column from the channel group to **Session source / medium**. Now you'll see them one by one, for example `chatgpt.com / ai-assistant`.

If there's nothing at all, try a wider date range. Many sites still get only a handful of these visits each week.

**What isn't in there:** AI Overviews and AI Mode, the AI answers inside Google Search. Google counts those as Organic Search. Since December 2026 there's a separate report for them, the [Generative AI report](https://support.google.com/analytics/answer/10737381), which appears once you link Search Console.

## When you need your own channel

| Your situation | What to use |
|---|---|
| You want a rough idea of AI traffic from now on | The built-in AI Assistant channel |
| You want ChatGPT on its own row | A custom channel group |
| You want to see 2025 and early 2026 | A custom channel group, as it also applies to past data |
| You want to add a small or new assistant | A custom channel group |

That third row is the surprise. Google says custom channel groups [can be applied to your reports retroactively](https://support.google.com/analytics/answer/13051316). So once you've made one, last year's ChatGPT visits move out of Referral and into your new channel.

## Create the channel group

You need the Editor role. Free properties can have two custom groups, in addition to Google's own.

1. Open **Admin**. Under **Data display**, choose **Channel groups**.
2. Click **Create new channel group**. You'll start with a copy of Google's default, which is what you want, because the other channels keep working as before.
3. Name it "Channels with ChatGPT", or anything your team will understand.
4. Click **Add new channel** and name it **ChatGPT**.
5. Add a condition: **Source**, **matches regex**, and paste the first pattern below.
6. Click **Save channel**. Add a second one named **Other AI assistants** with the second pattern.
7. Click **Reorder**. Drag both to the top, with ChatGPT first. This step is the one people miss. GA4 puts a visit in the *first* channel that fits, so if Referral sits higher, your new channel stays empty.
8. Click **Apply**, then **Save group**.

### The regex to copy

For ChatGPT alone:

```
^(chat\.openai\.com|(.*\.)?chatgpt\.com|chatgpt|openai)$
```

For the other assistants:

```
^((.*\.)?perplexity(\.ai)?|(.*\.)?claude\.ai|gemini\.google\.com|(.*\.)?copilot\.(microsoft\.)?com|(.*\.)?deepseek\.com|(.*\.)?grok\.com|(.*\.)?meta\.ai|(.*\.)?mistral\.ai|(.*\.)?you\.com)$
```

A regex is a pattern for matching text. In these, `^` means "starts here", `$` means "ends here", `\.` is a real dot and `|` means "or". So the first pattern accepts `chatgpt.com` and `www.chatgpt.com`, and leaves out something like `chatgpt-tips-blog.net`, which is only a website about ChatGPT.

### Why we don't use Google's sample pattern

Google's help page has [an example of its own](https://support.google.com/analytics/answer/13051316). It's shorter and broader, with parts such as `.*gpt.*` and `.*copilot.*`. That catches more, including blogs and tools with those letters in their name. It also begins with `^.*ai`, which accepts any source that ends in the letters "ai", assistant or not. We'd rather list exact addresses and add to them every few months.

To find new ones, look through your Referral sources once a quarter for names you don't recognize. Add each to the pattern with another `|`.

## Use the new channel in your reports

Go back to **Traffic acquisition**, click the name of the first column and choose your new group. Google lets you use it in the acquisition reports, in explorations, and as an extra column elsewhere.

If you'd like everyone to see it by default, go to **Admin > Channel groups**, click the pencil at the top and make your group the **primary channel group**. Keep in mind that the primary setting works from that day forward.

Now compare four things for ChatGPT and your other channels: sessions, engagement rate, key events and the share of sessions that had a key event. That last column tells you the most, as AI traffic is usually small in number.

Here's a made-up month for a small SaaS:

| Channel | Sessions | Sign-ups | Sign-up rate |
|---|---|---|---|
| Organic Search | 6,000 | 120 | 2.0% |
| ChatGPT | 250 | 15 | 6.0% |
| Organic Social | 1,500 | 15 | 1.0% |

ChatGPT ties with social on sign-ups, with a sixth of the visits. On 250 sessions, though, a few people either way change the picture, so give it two or three months before you plan around it.

## Why your number is too low

Every tool undercounts ChatGPT, and it helps to know how.

**Some visits arrive with no label.** ChatGPT usually adds `utm_source=chatgpt.com` to the links it shows. When it doesn't, and the browser doesn't say where the visit came from either, GA4 has nothing to go on and files it under Direct. In October 2026, a bug [dropped those tags for about a week](https://www.seroundtable.com/utm-parameters-missing-chatgpt-42299.html). One analyst who looked at around 500 pages saw 31,000 fewer ChatGPT visits a day and 26,000 more direct ones.

**Some people read your name and type it in.** They ask ChatGPT for a recommendation, then search for you or enter your address. Those visits count as search or direct, and no setting will change that.

**Some tags are only half filled in.** ChatGPT sends a source and no medium. If you find `chatgpt.com / (not set)` in your reports, your custom channel will still catch it, because it looks at the source alone. That's one more point in its favor.

If ChatGPT matters to your business, add a "How did you hear about us?" question to your sign-up form. It catches the people who leave no trace.

## From visits to paying customers

GA4 will take you as far as sign-ups, or the first payment if you send it one. What it can't easily show is whether those customers are still paying in six months.

PulseARR does that part, and it's our product, so judge it with that in mind. ChatGPT, Claude, Gemini and Perplexity each get their own row with no regex to keep up to date, and next to each you'll see new MRR from Stripe. In our demo's sample data, ChatGPT sends 607 of 12,545 visitors, which is under 5%, and brings $1,289 of $4,689 in new MRR, or 27%. It needs Stripe and a small script. If you'd like to stay with free methods, our general guide to [tracking ChatGPT traffic](#track-chatgpt-traffic) covers a few that don't need GA4 at all.

There's also a list of [tools made for AI traffic](#best-ai-traffic-analytics-tools), including some that tell you when an assistant mentions you without a click.

## FAQs

### What is the source and medium for ChatGPT in GA4?

Usually `chatgpt.com / ai-assistant`. Visits from before May 2026 are more likely to say `chatgpt.com / referral`, and older ones may use `chat.openai.com`.

### Does GA4 show what people asked ChatGPT?

No. No website analytics tool can see the conversation. You can look at the landing page and make a good guess about the question it answered.

### Should I block AI crawlers?

That's a separate decision. OpenAI uses [different robots](https://platform.openai.com/docs/bots) for search results and for training. If you block the search one, called OAI-SearchBot, your pages won't be shown in ChatGPT's search answers, so you'd lose visits.

### Do crawler visits show up as ChatGPT traffic?

They shouldn't. Most crawlers don't run analytics scripts, and GA4 leaves out known bots.

## Make the group while you remember

It takes ten minutes, and it fills in your past visits as well, so you'll have a year of trend to look at right away. Once you can see the visits, the next question is which ones pay. You can see what that looks like in [PulseARR's sample data](https://app.pulsearr.com/demo), where ChatGPT sits at the top.
