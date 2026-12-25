# Everything from Umami and FounderData, once

Written December 24, 2026, and put in build order the same day. Status: a plan. Customers and Cohorts are built on this branch, nothing else here is. It goes beside `docs/build-plan.md` and doesn't replace its milestones. Compared with Umami 3.5.1 (commit 71b7be5) and FounderData (commit bec457b).

**In one line:** connect Stripe and see how much you're making, why it changed, and which channels bring customers who pay.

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

## 3. The build, in order

Eight releases. Each one is a pull request that works by itself, so we can stop after any of them. Releases 1 to 6 make everything in the clickable demo real. Decide on 7 and 8 from what customers ask for.

U is Umami, F is FounderData core, P is FounderData Pro. Two letters mean both have it and we build it once.

| # | Release | What it answers | Waits for |
|---|---|---|---|
| 0 | Customers and Cohorts | Who pays, and do they stay | A yes to merge |
| 1 | Dig in | Which visitors and pages bring money | Nothing, except the privacy notice for time on page |
| 2 | Revenue in depth | Why MRR changed, and where it's going | Nothing |
| 3 | Reports and alerts | What needs a look today | A Resend plan, a Slack app |
| 4 | Channels and ad spend | What a customer costs from each channel | Google, Meta and X for part of it |
| 5 | Funnel, errors and speed | Where people get stuck | The privacy notice |
| 6 | Replays, clicks and A/B tests | Why they get stuck, and what fixes it | The privacy notice |
| 7 | More places money comes from | The same numbers without Stripe | An account with each |
| 8 | Share and build | Taking the numbers elsewhere | Nothing, except the phone app |

### Release 1. Dig in
| Feature | From | With money |
|---|---|---|
| Explore: split anything by anything (source, then first page), sort, copy, compare with before | U | New MRR and MRR per visitor on every row |
| Press any row to filter, down to the customers behind it | U | Names and MRR |
| Saved views | U | |
| Pages: visitors, views, time on page, how many leave there, what came before and after | U F | New MRR from everyone who saw the page |
| Pages per visit, time per visit, left after one page | U F | |
| Who is on the site now, busiest hours | U F | Paying customers stand out |
| Leave out my own visits, language, links that lead off the site | U F | New MRR per row |

**Already there:** filters on the whole Overview, `breakdown()` with filters (the second level is the same read with one more filter), and every page view with its time and visit.

**Explore, built** (`020_explore.sql`, with `021_demo_explore.sql` and `022_mcp_explore.sql` for the demo and AI apps; the screen is `src/app/(app)/overview/explore/`):
- `explore()` is `breakdown()` with people identified for the first time and the same number of days before. `explore_customers()` is who's behind a number. `saved_views` keeps up to 50 views for a workspace.
- The column says "Identified", as Visitors does. People who already had an account are identified the first time they sign in after the script goes in, so "Signups" would overstate it.
- On 700,000 visitors it takes about 1.2 seconds for 30 days and 2.5 for 90. It costs nothing to run: the same server, and a few kilobytes for saved views.

**Pages, built** (`023_pages.sql`, with `024_demo_pages.sql` and `025_mcp_pages.sql`; the screen is `src/app/(app)/behavior/`):
- `pages()` is every page and the days as a whole, `page()` one page with what came before and after it, `on_now()` who's on the website, and `busy_hours()` visits by weekday and hour.
- A visit belongs to the day it started and is read past midnight. It has ended after 30 minutes with nothing new, so someone still reading hasn't "left".
- A page's new MRR is from customers who saw it before they paid, on any of their browsers. One customer can count on several pages, so that column is never added up.
- Anonymous page views are kept 90 days, so Behavior offers 7, 30 and 90 days.
- Who's on now sits on Visitors. Busiest hours sits under Pages, because on Visitors it would be below 50 rows.

**Speed**, measured for 30 days: 0.1 seconds on 44,000 page views (a team in the cost model has about 30,000), 0.7 on 285,000 and 3 on 1.3 million. That misses the plan's one second on a million. Daily totals would fix it if a team that size signs up.

**Time on page, built and off.** `pulse.js` counts the time a page is visible and sends it as the page is hidden or left, to the same address as today, so no customer edits their website.
- The script sends time only when our server asks, by answering a page view with 202 instead of 204. Until then nothing about time leaves the browser.
- **To turn it on**, with language and links below: publish the new privacy policy and terms, send the 30-day notice, wait until `EFFECTIVE` in `homepage/privacy.ts`, then set `COLLECT_MORE=on` for `pulsearr-web`. `collectMore` in `/api/health/setup` turns true. Removing it stops all three again.
- It never counts toward a plan's events or the website's daily limit, and has a limit of its own.
- A tab in the background doesn't count, and one page stops at 30 minutes.
- A repeat keeps the longer time. A time for an unknown page view is dropped.
- Page views without a time show "—" and stay out of averages. The time columns appear with the first time, so views have history and time starts the day it's turned on.

**Language and links to other websites, built and off** until the same switch (`026_links.sql`, with `027_demo_links.sql` and `028_mcp_links.sql`).
- Language is the first one the browser asks pages for, without its region ("Portuguese" for `pt-BR`). It joins the filters, Explore and the Overview once a website has some (`sites.has_languages`). Before that everyone's would be unknown.
- `pulse.js` sends a click on a link to another website: its host and path, never what's after the `?`. The team's own subdomains don't count. `links()` lists them under Pages with the new MRR of people who used one before paying.
- These clicks never count toward a plan's events, because nobody asked for them. They do count toward the website's daily limit.

**Leave out my visits, built and on.** Settings, Website opens the team's site with `?pulsearr=ignore`. The script then keeps one cookie, forgets its others and sends nothing from that browser, and says so in the corner with a way back. It's for one browser at a time, and visits from before stay until that visitor is deleted. Safari can forget it after a week without a visit, as it does with every cookie a script sets.

**Done when:**
- Explore's rows add up to Overview's numbers for every pair of splits, as `breakdown()` does today.
- Tests cover a time sent twice, out of order, for another website, after its visitor was deleted, and that a plan's count doesn't move.
- Pages opens in under a second on the page views a team in the cost model has.
- `/demo`, `demo_read` and the MCP server have the new reads.

### Release 2. Revenue in depth
| Feature | From | With money |
|---|---|---|
| 14 missing metrics (31 in all), cash and refunds beside MRR | P (and Baremetrics) | It is the money |
| Month by month table, CSV export of every card | P (and Baremetrics) | |
| Notes on charts | U F | On MRR and visitors alike |
| Forecast with sliders and a goal date | Ours (M9) | |
| Public page with chosen totals | U F | Never a customer's name |

**Build:** a migration for notes and public links. Metrics are read from the movements and charges we already store. The forecast is plain arithmetic on them, with no AI and no cost.

**Done when:** each new metric has a fixture test with a number worked out by hand, including refunds, a currency change and webhooks out of order. A public link that's turned off stops working at once.

### Release 3. Reports and alerts
This is M3 of the build plan, filled in.

| Feature | From | With money |
|---|---|---|
| Weekly report by email (built) | F P | MRR, what moved it, who left, and which source brought new customers |
| Alerts for payments, failed renewals and cancels, by email, Slack, Discord, Telegram or webhook | F P | The amount on each |
| Alert when a number passes a limit, kept in a list for 90 days | P | |
| Quiet website or stopped Stripe | F | |
| What to do next, and whether each noted change worked | P | What it's worth a month |

**Build:** a migration, jobs on the queue we have, `sendEmail()`. "What to do next" follows written rules with a smallest sample size, so it never invents a tip from three visitors.

**Done when:** a lost job or a repeated webhook sends one alert, never two or none.

### Release 4. Channels and ad spend
| Feature | From | With money |
|---|---|---|
| First or last channel gets the credit, goals by channel | U F | Moves MRR between channels |
| "How did you hear about us?" | F P | MRR per answer |
| Ad spend by CSV, then Google Ads and Meta Ads | U P | Cost per customer, return on spend, months to pay back |
| Search Console: searches, pages losing clicks, two pages on one search | U P | MRR of visitors who landed there |
| Which X post brought them | P | MRR per post, marked "probable" |

**Build:** a migration. Credit, the question and CSV spend ship first because they wait for nobody. Google, Meta, Search Console and X follow one at a time as each approval lands, with one-click sign-in.

**Done when:** first and last credit add up to the same total MRR. Spend matches the ad account to the cent, including days Google changes later.

### Release 5. Funnel, errors and speed
| Feature | From | With money |
|---|---|---|
| Funnels | U F | End at "Paid" and "Still paying" |
| Top paths to paying | U P | New MRR per path |
| Returning and gone quiet | U P | MRR at risk |
| Errors | U P | MRR of the people hit |
| Page speed | U F | New MRR by page |

**Build:** a migration. Funnel, paths and returning read events we already have. Errors and speed come from a second small file that loads only for teams that turn them on, so `pulse.js` stays small. Speed uses [web-vitals](https://github.com/GoogleChrome/web-vitals) (Apache-2.0), Google's own measurements.

**Done when:** a funnel's steps match Channels for the same people. One broken page can't fill the disk: the same error is one row with a count.

### Release 6. Replays, clicks and A/B tests
| Feature | From | With money |
|---|---|---|
| Session replays, with what to fix first | U P | Filter to paying customers |
| Click and scroll maps | U P | |
| A/B tests and feature flags | P | Judged on MRR per visitor |

**Build:** a migration, and recordings on Backblaze B2 for 30 days. Recording uses [rrweb](https://github.com/rrweb-io/rrweb) (MIT), and picking and judging a test's versions starts from [GrowthBook](https://github.com/growthbook/growthbook)'s open code (MIT, never its enterprise folders). Off by default, all text and typing hidden in the browser before anything is sent.

**Done when:** a test page full of passwords, cards and emails leaves none of them in a recording. Deleting a visitor deletes their recordings. A test never names a winner before it has enough customers.

### Release 7. More places money comes from
| Feature | From |
|---|---|
| Paddle, Lemon Squeezy, Polar, Dodo Payments, Gumroad, RevenueCat, App Store | F (M8 in the build plan) |
| Other income: ads, affiliates, sponsors. Never counted as MRR | F |
| History from ChartMogul and RevenueCat | P |
| Traffic history from Plausible and DataFast, and from Umami | F, and ours |

**Build:** one source at a time, starting with the one customers ask for most. FounderData turns these into payments, and our MRR rules need subscriptions, so each source passes its own fixture tests before it shows a number.

### Release 8. Share and build
| Feature | From |
|---|---|
| Custom dashboards | U P |
| A revenue badge for a website | U F |
| Short links and tracking pixels | U |
| API keys with only the access they need | U F |
| Events from the team's server, with any details | U F |
| More MCP tools | U F P |
| iPhone app tracking and App Store reports | F P |
| A PulseARR phone app with a push for each payment | P |

## 4. Menu

One new item, **Behavior**. Everything else is a tab on a page people already know.

| Menu | Tabs |
|---|---|
| Overview | Summary, Explore |
| Revenue | Now, Forecast |
| Customers | All, Cohorts |
| Visitors | |
| Companies (on that plan) | |
| Channels | Channels, Ads, Searches, X posts, Heard about us |
| Behavior | Pages, Funnel, Replays, Clicks, A/B tests, Errors, Speed |
| Feed | |

A tab appears with its release, so nobody sees an empty one.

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

Estimates on top of `docs/costs.md`. Each release puts its real numbers in `scripts/cost-model.mjs` when it's built.

| Per month | Beta (50 teams) | Growth (500 teams) | Assumes |
|---|---:|---:|---|
| Replays on Backblaze B2 | $0.09 | $0.88 | 13,000 visits a team, 15% recorded (Umami's default), 150 KB each (FounderData's figure), 30 days |
| Reading X posts | $2.25 | $22.50 | 3 in 10 teams, 30 posts each, $0.005 a post (FounderData's docs, check) |
| Google, Meta and Search Console APIs | $0 | $0 | Free to call (check) |
| Weekly reports and alert emails | $0 | $0 | Already counted in M3: $20 and $180 |
| Time on page | $0 | $0 | One more small request a page view: about 1.5 million a month at Beta and 15 million at Growth (6 a second on average) on the same server |
| **Added** | **$2.34** | **$23.38** | |

**Server space:** maps, speed and errors add about 2 GB at Beta and 21 GB at Growth, before backups. `docs/costs.md` already expects visits to outgrow the server's disk at Growth, so measure real sizes in release 5 first.

An Apple developer account ($99 a year, check) is needed only for the phone app.

## 8. What only the owner can do

| When | What |
|---|---|
| Now | Say yes to merging Customers and Cohorts, since release 1 builds on them |
| Now | Apply to Google (Ads and Search Console) and Meta. Their reviews take longest, and release 4 waits for them. Check Claritia's approvals first |
| During release 1 | Send one 30-day notice. Billing needs one already (`docs/plans.md`, section 6), so the same email can cover time on page, errors, speed, clicks and replays. Move `EFFECTIVE` in `homepage/privacy.ts` if the email goes out after January 2 |
| Before release 3 | PulseARR's own Resend plan, and a Slack app |
| Before release 4 | An X API account, with a spending limit |
| Before release 6 | A Backblaze B2 bucket for recordings |

## 9. Before each risky part ships

- **Time on page:** goes in the privacy policy and the Data Processing Addendum in the same pull request. It's built in release 1 but stays off on the server until the notice's 30 days are over. It says how long, never what someone did on the page.
- **Replays and clicks:** off by default, all text and typing hidden, wait for cookie consent, 30 days' notice given first. The code loads only for teams that turn it on.
- **Sending purchases back to Meta:** shares customers' hashed emails, so off by default with its own consent line.
- **Public links:** totals only, never a customer's name.
- **Outside code:** a library is added in the release that uses it, never earlier, with its licence in `THIRD_PARTY_NOTICES.md`.
- **Every release:** a security review with the skills in `.claude/skills`, full tests, the cost model updated, the demo updated, and screens checked on a phone and a computer before it merges. Merging to `main` puts it live.
