# Everything from Umami and FounderData, once

Written December 24, 2026. Status: a plan, nothing here is built. It goes beside `docs/build-plan.md` and doesn't replace its milestones. Compared with Umami 3.5.1 (commit 71b7be5) and FounderData (commit bec457b).

**The rule:** every report shows money. A page, an error or a funnel step says what the people behind it pay.

---

## 1. What we may copy

| Source | License | What that means |
|---|---|---|
| Umami | MIT | Code can be adapted. Keep the notice in `THIRD_PARTY_NOTICES.md`. |
| FounderData core (the public repository) | MIT | Same. |
| FounderData Pro (`pro/`, a private repository) | Paid. No use in other software, no running it for other people's sites | **Never buy it to copy from, never read its code.** We build our own version from what its public pages say it does. |

FounderData runs on Cloudflare Workers and D1, and Umami on Prisma. PulseARR runs on Postgres, so queries are rewritten either way. Small pure parts are what's worth adapting.

## 2. Already in PulseARR

Visitors, sources, channels, campaigns, first pages, countries, devices and filters. Paid clicks told apart by click id. Rented servers left out. A journey for each person, joined across browsers by sign-in. Delete one visitor. Revenue feed, 17 subscription metrics, customers with CSV export, cohorts, a 30-day goal, a setup checklist, teams with roles, and an MCP server.

## 3. The merged list

U is Umami, F is FounderData core, P is FounderData Pro. Two letters mean both have it and we build it once.

### Step 1. Metrics and quick wins
| Feature | From | With money |
|---|---|---|
| 14 missing metrics, monthly breakout table, CSV export of every card | P (and Baremetrics) | It is the money |
| Notes on charts | U F | On MRR and visitors alike |
| Who is on the site now | U F | Paying customers stand out |
| Bounce rate, time on site, busiest hours | U F | New MRR by hour |
| Language, links that lead off the site | U F | New MRR per row |
| Leave out my own visits | F | |

### Step 2. Channels
| Feature | From | With money |
|---|---|---|
| Goals by channel | U F | Goal to paid |
| First or last channel gets the credit | U F | Moves MRR between channels |
| "How did you hear about us?" | F P | MRR per answer |
| Saved segments, any two periods side by side | U | |
| Google Ads, Meta Ads, and other spend by CSV | U P | Cost per customer, return on spend, months to pay back |
| Search Console: searches, pages losing clicks, two pages on one search | U P | MRR of visitors who landed there |
| Which X post brought them | P | MRR per post, marked "probable" |

### Step 3. Forecast, reports and alerts
Forecast is ours (M9 in the build plan). Reports and alerts are M3 there, and this fills them in.
| Feature | From | With money |
|---|---|---|
| Forecast | Ours | |
| Weekly report, and alerts by email, Slack, Discord, Telegram or webhook | F P | Payments, failed renewals, cancels |
| Quiet website or stopped Stripe | F | |
| Alert when a number passes a limit, kept in a list for 90 days | P | |
| What to do next, and whether each noted change worked | P | What it's worth a month |

### Step 4. Behavior and site health
| Feature | From | With money |
|---|---|---|
| Funnels | U F | End at "Paid" and "Still paying" |
| Common paths | U P | |
| Returning and gone quiet | U P | MRR at risk |
| Session replays, with what to fix first | U P | Filter to paying customers |
| Click and scroll maps | U P | |
| Page speed | U F | New MRR by speed |
| Errors | U P | MRR of the people hit |
| A/B tests and feature flags | P | Judged on MRR per visitor |

### Step 5. More places money comes from
| Feature | From |
|---|---|
| Paddle, Lemon Squeezy, Polar, Dodo Payments, Gumroad, RevenueCat, App Store | F (M8 in the build plan) |
| Other income: ads, affiliates, sponsors. Never counted as MRR | F |
| History from ChartMogul and RevenueCat | P |
| Traffic history from Plausible and DataFast, and from Umami | F, and ours |

Core turns these into payments. Our MRR rules need subscriptions, so each source needs its own fixture tests before it shows a number.

### Step 6. Share and build
| Feature | From |
|---|---|
| Custom dashboards | U P |
| Public links and a badge | U F |
| Short links and tracking pixels | U |
| API keys with only the access they need | U F |
| Events from the team's server, with any details | U F |
| More MCP tools | U F P |
| iPhone app tracking and App Store reports | F P |
| A PulseARR phone app with a push for each payment | P |

## 4. Menu

Two new items: **Behavior** (goals, funnels, paths, returning, replays, maps, tests) and **Site health** (speed, errors). The rest goes into Overview, Metrics, Channels, Feed and Settings.

## 5. Left to our other apps

Building these here would copy a sister app. PulseARR connects to it and adds the MRR.

| Feature | From | Lives in |
|---|---|---|
| What ChatGPT, Claude, Gemini and Perplexity say about the brand | P | Arrowsterr |
| Google rank tracking, keyword research, page audits, link building | P | Arrowsterr (check what it covers) |
| Sending email, an inbox, templates, delivery reports | P | Omniscient (check what it covers) |

Claritia's docs already plan Google, Meta and LinkedIn Ads sign-ins. Look there before writing ours, and reuse its Google and Meta approvals if one app may serve both.

## 6. Left out

- **App Store keyword ranks from Apple's own endpoints.** FounderData itself says Apple's terms don't allow it.
- **Plan**, FounderData's to-do list for coding agents. It isn't analytics.
- Umami's hosting admin, other databases and 50 or so translations. FounderData's Cloudflare setup.

## 7. Running cost

Estimates on top of `docs/costs.md`. Each step puts its real numbers in `scripts/cost-model.mjs` when it's built.

| Per month | Beta (50 teams) | Growth (500 teams) | Assumes |
|---|---:|---:|---|
| Replays on Backblaze B2 | $0.09 | $0.88 | 13,000 visits a team, 15% recorded (Umami's default), 150 KB each (FounderData's figure), 30 days |
| Reading X posts | $2.25 | $22.50 | 3 in 10 teams, 30 posts each, $0.005 a post (FounderData's docs, check) |
| Google, Meta and Search Console APIs | $0 | $0 | Free to call (check) |
| Weekly reports and alert emails | $0 | $0 | Already counted in M3: $20 and $180 |
| **Added** | **$2.34** | **$23.38** | |

**Server space:** maps, speed and errors add about 2 GB at Beta and 21 GB at Growth, before backups. `docs/costs.md` already expects visits to outgrow the server's disk at Growth, so measure real sizes in step 4 first.

An Apple developer account ($99 a year, check) is needed only for the phone app.

## 8. Before each risky part ships

- **Replays and maps:** off by default, all text and typing hidden, wait for cookie consent, privacy policy updated and 30 days' notice given first. The code loads only for teams that turn it on.
- **Google and Meta:** their approval of our app. Apply during step 1.
- **Sending purchases back to Meta:** shares customers' hashed emails, so off by default with its own consent line.
- **Public links:** totals only, never a customer's name.
