---
title: How to Connect Claude to Your Website Analytics
description: Connect Claude to PulseARR or Google Analytics in a few steps, learn what to ask first, and see how to check an answer before you act on it.
publish: 2027-01-14T18:40:00-05:00
---

Claude can answer questions about your website's numbers once you give it a connection to your analytics tool. You ask "which page brought in the most customers this month?", Claude looks it up, and you get an answer in a sentence with no report to build.

The connection is made with something called an MCP server. You can think of it as a door that your analytics tool opens for AI apps, with a list of things they're allowed to look at. You don't need to build one. You only need its address.

This guide covers two tools. PulseARR, which is ours, takes a couple of minutes and no code. Google Analytics has an official option too, and it's a good one if you're comfortable with a terminal.

## Which route fits you?

| | PulseARR | Google Analytics 4 |
|---|---|---|
| What Claude can read | Traffic, plus new MRR, churn and customers from Stripe | Traffic, events, funnels and conversions |
| Setup | Paste an address and sign in | Python, a Google Cloud project and a command |
| Works in | Claude on the web, desktop and phone, and Claude Code | Claude Code most easily |
| Can it change anything? | No, every tool only reads | Read-only unless you turn on writing |
| Cost of the connection | Included in every plan, also the free one | Free |

MRR is monthly recurring revenue, what your subscriptions bring in each month.

If all you want is traffic and you already use Google Analytics, start there. If your question has the word "paying" in it and you bill through Stripe, PulseARR is the better fit, because Google Analytics only knows about money someone has sent to it.

## Connect Claude to PulseARR

You'll need a PulseARR workspace with the script on your website, and Stripe connected if you want revenue answers.

1. In Claude, open [your connectors](https://claude.ai/customize/connectors).
2. Select **Add**, then **Add custom connector**.
3. Paste this address: `https://app.pulsearr.com/mcp`
4. Select **Continue**, then **Add**.
5. Select **Connect**, and sign in to PulseARR.
6. Pick the workspace Claude may read, and select **Allow**.

There's no key to copy or keep safe. You sign in, and Claude gets its own pass that you can cancel later.

A few things that depend on your Claude plan, according to [Anthropic's guide](https://support.claude.com/en/articles/11175166):

- **Free:** you can add one custom connector.
- **Pro and Max:** follow the steps above.
- **Team and Enterprise:** an owner adds the connector for the organization first, and then each person connects.

### If you use Claude Code

Run this in your terminal:

```
claude mcp add --transport http pulsearr https://app.pulsearr.com/mcp
```

Then open Claude Code, type `/mcp`, pick **pulsearr** and sign in.

## Connect Claude to Google Analytics 4

Google publishes [its own MCP server](https://github.com/googleanalytics/google-analytics-mcp) for Analytics. It runs on your computer, so there's more to prepare. Set aside half an hour the first time, and don't be put off if the Google Cloud part is fiddly. It is for everyone.

1. **Install pipx,** a small program that runs Python tools. You'll need Python 3.10 or newer.
2. **Turn on two APIs** in a Google Cloud project: the Google Analytics Admin API and the Google Analytics Data API.
3. **Sign in from your terminal** with read-only access. You'll first create an OAuth client in Google Cloud and download its file:

```
gcloud auth application-default login \
  --scopes https://www.googleapis.com/auth/analytics.readonly,https://www.googleapis.com/auth/cloud-platform \
  --client-id-file=YOUR_CLIENT_JSON_FILE
```

4. **Copy the path** it prints after "Credentials saved to file".
5. **Add the server to Claude Code,** with your path and project ID filled in:

```
claude mcp add analytics-mcp \
  --scope user \
  -e "GOOGLE_APPLICATION_CREDENTIALS=PATH_TO_CREDENTIALS_JSON" \
  -e "GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID" \
  -- pipx run analytics-mcp
```

Notice `analytics.readonly` in step 3. Google's server has a few tools that can create things, such as a key event, and they stay off unless you add the `--allow-write` setting. We'd leave them off.

To use it with Claude in a browser, a developer has to host the server somewhere online and set up sign-in. For one person, that's rarely worth it.

### No terminal? There's a low-tech way

Export a report from Google Analytics as a CSV file, attach it to a chat, and ask your question. Claude only sees what's in that file, so you'd repeat it each time. For a monthly look, that's fine.

## What to ask first

Start with a question you already know the answer to. If Claude says you had 3,200 visitors last month and your dashboard agrees, you can relax a little.

Then try one of these:

- "How many visitors did we have in the last 30 days, compared with the 30 days before?"
- "Which three sources brought the most new customers, and how many visitors did each need?"
- "Which page do people see first before they become customers?"
- "Did anything unusual happen to traffic in the last two weeks? Give me the days."

The questions that work best name a period and a number. "How's the website doing?" gets a long, polite essay. For more to copy, see our [15 questions to ask your analytics with AI](#ai-data-analysis-prompts).

## Three habits that keep answers reliable

**Ask for the dates.** "Last month" could be a calendar month or 30 days. Add "tell me the exact dates you used" and you'll catch most mix-ups.

**Ask for the raw numbers.** A percentage sounds firm even when it's built on four customers. "Show the counts behind it" keeps you grounded.

**Separate facts from guesses.** Claude can read that visits fell on Tuesday. Why they fell is an idea, and it will sound every bit as confident. Try ending with: "Say which parts come from the data and which are your interpretation."

## What gets shared, and how to stop it

When Claude answers, the numbers it looked up pass through Anthropic's service, under Claude's own terms. With PulseARR, that can include your visitors' and customers' names, emails and what they pay. Card numbers are never included, because we don't have them.

You can disconnect at any time. In PulseARR, open **Settings**, then **AI apps**, and remove the connection. It stops working right away. You can also remove the connector in Claude. We go through this in more detail in [is it safe to connect AI to your business data](#is-it-safe-to-connect-ai-to-business-data).

## If it isn't working

| What you see | What to try |
|---|---|
| No option to add a connector | On a Team or Enterprise plan, ask an owner |
| Claude answers from general knowledge | Say "use PulseARR" or the tool's name in your question, and check the connector is on for this chat |
| "No numbers yet" | Check that the script is on your site and Stripe is connected |
| It asks you to sign in again | A PulseARR connection ends after 60 days without use, so connect once more |
| Google Analytics returns nothing | Make sure you signed in with the account that can see that property |

## FAQs

### Can Claude read Google Analytics directly?

Yes, through Google's Analytics MCP server, which you set up yourself. Without a connection, Claude can only work with a file or screenshot you give it.

### Do I need a paid Claude plan to connect analytics?

Not for one connection. Anthropic says free users can add one custom connector. Paid plans allow more.

### Can Claude change my analytics settings?

Not through PulseARR, where every tool only reads. With Google's server it can't either, unless you switch on write access and sign in with permission to edit.

### Is Claude good at analyzing data?

It's good at finding, comparing and explaining numbers that a tool hands it. It's weaker when it has to guess what a number means for your business, so bring your own knowledge to that part.

## Ask one real question today

Think of a question you've been meaning to look up for weeks, and make that your first one. If you'd like to see what Claude could be reading, browse the same traffic and revenue screens in the [PulseARR live demo](https://app.pulsearr.com/demo). Other servers that work alongside it are in our list of [MCP servers for marketing](#best-mcp-servers-for-marketing).
