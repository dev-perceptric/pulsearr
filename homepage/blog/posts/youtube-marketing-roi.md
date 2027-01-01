---
title: How to Track YouTube Sales for a SaaS
description: Give each video its own link, see which ones bring paying customers, and give older videos credit for the sales that turn up months after you publish.
publish: 2027-02-14T07:58:00-05:00
---

Yes, you can find out how much money a YouTube video makes. Put a link in each description with that video's name in it, and keep the name attached to the visitor until they pay. A small channel can set this up in an afternoon, and it works for videos you published two years ago too, once you've edited their descriptions.

The patience comes afterward. Videos keep getting found, so a single one can bring customers for years, and a report from its first week tells you very little. We'll set up the links first and then look at how to judge a video fairly.

PulseARR is our own tool for seeing which channels bring Stripe subscribers, and it will show up in step 3. Steps 1 and 2 are free and work with everything.

## Where can viewers click?

Before tagging links, it helps to know which ones people can press. YouTube [keeps a list](https://support.google.com/youtube/answer/13748639?hl=en), and here's the short version:

| Place | Can people click it? |
|---|---|
| Description of a normal, long video | Yes |
| A comment on a normal video, such as one you've pinned | Yes |
| Description or comments of a Short | No |
| "Related video" link on a Short | Yes, to another video of yours |
| Your channel's profile | Yes, up to 14 links |
| Live chat on a horizontal live stream | Yes |

To add clickable links to descriptions, your channel needs access to YouTube's advanced features. If your links look like plain text, that's the first thing to check.

The Shorts rule catches a lot of people. You can write your address under a Short, and nobody can tap it. So for Shorts, send viewers to a longer video that has the link, or show a short address on screen that's easy to remember.

## Step 1: give every video its own link

Use one tag per video, and keep the pattern the same each time:

```
https://yoursite.com/?utm_source=youtube&utm_medium=social&utm_campaign=yt-invoice-tutorial
```

Here's why it's worth doing. Even without tags, your analytics can usually tell that a visitor came from YouTube. In [a December 2026 test by SparkToro](https://sparktoro.com/blog/dark-traffic-study-2026-google-analytics-missed-the-source-of-1-in-5-visits/), Google Analytics got it right for 87 of 88 visits. It just can't tell you *which video*. Every one of them says "youtube.com".

A few habits that make life easier later:

- Begin each campaign with `yt-`, so your videos sort together in a long list.
- Name the video by its topic and not its number. In a year, `yt-invoice-tutorial` will mean something and `yt-ep14` won't.
- Place the link in the first two lines of the description. YouTube hides the rest until somebody presses "more".
- Keep a list of video titles and tags in a spreadsheet.

If you have a lot of older videos, don't try to do them all. Sort by views in the last 28 days and update the top ten. Those are the ones still working for you.

### Send people somewhere that fits

The page matters as much as the tag. A viewer who just watched you build an invoice wants to build an invoice. If they land on a general homepage, they have to work out where to go next. A page that says "Here's the template from the video" gives them the next step right away.

## Step 2: count the people who don't click

Plenty of viewers watch on a TV, or on a phone while cooking. They won't press a link. They'll remember your name, and look it up on Monday.

You can catch some of them in two ways:

- **Say an easy address out loud.** `yoursite.com/video` can forward to your homepage with a tag on it. Anyone who types it gets counted as YouTube.
- **Ask at sign-up.** "How did you hear about us?" will pull in a surprising number of people who write "your YouTube channel".

Here's a redirect you can use if your site runs on Next.js. Most hosting tools have a similar setting:

```js
// next.config.js
module.exports = {
  async redirects() {
    return [
      {
        source: "/video",
        destination:
          "/?utm_source=youtube&utm_medium=social&utm_campaign=yt-spoken",
        permanent: false
      }
    ]
  }
}
```

`permanent: false` keeps browsers from remembering the redirect forever, so you can change the destination later.

## Step 3: connect viewers to payments

Now you know who arrived from which video. Next is finding out who subscribed, and it may not happen soon.

Think about how people use tutorials. Somebody watches your video in March because they're curious. They get a job in July where they need the thing. They come back, start a trial, and pay in August. If your tool only looks at the last visit, or forgets people after a month, the video gets no credit at all.

So whatever you use, check two things: does it remember the *first* visit, and for how long?

- **Your own code:** save the first `utm_campaign` in a cookie and then on the account. [Here's how](#track-signup-source).
- **PulseARR:** the first visit stays with the customer. It's matched to the Stripe subscription through an ID passed along at checkout, or by email when the person signs in. Group by Campaign and your `yt-` tags line up with new customers and new MRR beside them. MRR is monthly recurring revenue, what your subscriptions bring in each month.
- **Google Analytics:** good at showing visits and sign-ups by campaign. Subscription payments and cancellations take extra work to add.

There's a limit that applies to all three. If someone watches on the TV and later visits on a laptop without clicking, no tool can join those up. That's what the question at sign-up is for.

## Judge a video by its age

Put your videos in a table by how many customers they've brought *so far*, next to how old they are. Comparing a two-week-old video with a two-year-old one isn't fair to the younger one.

| Video (made up) | Age | Views | Link visits | Customers | New MRR | MRR for each month live |
|---|---|---|---|---|---|---|
| Invoice tutorial | 14 months | 22,000 | 610 | 14 | $406 | $29 |
| Year in review | 11 months | 48,000 | 190 | 1 | $29 | $3 |
| Us vs the big name | 5 months | 3,100 | 340 | 9 | $261 | $52 |
| Product tour | 1 month | 900 | 75 | 1 | $29 | $29 |

Look at the third row. It has the second-fewest views and the best result for its age. People who search for a comparison are close to choosing, so a few thousand of them can beat fifty thousand who enjoy your stories.

The "Year in review" isn't a failure. It may have made people trust you. It just won't persuade your accountant.

## Work out whether it pays

Count the whole cost of a video, including your time. Say you spend 12 hours on one at $60 an hour, plus $150 for editing. That's $870.

The invoice tutorial brings $406 a month from its 14 customers, so at that level it covers its cost in a little over two months. It took 14 months to get there, though, so here's a fairer question: how long until the money *actually collected* passed $870?

Suppose one $29 customer joined each month, and everybody stayed. After month 1 you've collected $29. After month 2 it's $29 + $58 = $87. Carry on and it goes $174, $290, $435, $609, $812, and by month 8 you reach $1,044. So the video paid for itself in its eighth month, and everything since has been a bonus.

That pattern is typical of videos and articles: slow to start, then pleasantly steady. It's why we'd never cancel a channel after one quarter. The same thinking applies to writing, which we cover in [content marketing ROI](#content-marketing-roi).

## Sponsoring somebody else's channel

If you pay a creator to mention you, everything above still works, with one difference: you paid up front, so you have a date to measure from. Give each creator their own campaign name, for example `yt-sponsor-alexbuilds-feb`, and give the sale at least 90 days. There's a full guide in [how to track influencer marketing ROI](#influencer-marketing-roi), including how to compare two creators.

## FAQs

### Can YouTube Analytics show me sales?

No, not for your own website. It shows views, watch time and how many people clicked certain elements inside YouTube. Once somebody leaves for your site, your own analytics takes over.

### How many views do I need before this is worth doing?

There's no minimum for adding a tag, since it takes seconds. For comparing videos, wait until each has brought about 5 customers, or group similar videos together until they have.

### Should I use a link shortener in descriptions?

You can, and we'd lean toward the full address. Viewers can see where it goes, and there's no extra service that might stop working in three years while your video is still getting views.

### What does `utm_medium=social` do for YouTube?

It tells your tool which group to put the visit in. Some people prefer `video`. Either is fine if you use the same one everywhere. In PulseARR, YouTube visits count as Social.

## One small job for today

Open your most watched video from the past month and check its description. Is there a link in the first two lines, with a tag that names the video? If not, fix that one and you'll start learning from it tonight. Then, when you'd like to see campaigns lined up with revenue, our [demo](https://app.pulsearr.com/demo/channels) shows how it looks with sample data. Happy filming.
