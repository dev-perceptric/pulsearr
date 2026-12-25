# M7, part 1: Visitors and channels

Written December 22, 2026. This part of M7 shows who visits a team's website, gives them a name when they sign up, ties them to their Stripe customer when they pay, and adds up MRR by where customers first came from. It covers the "small script" in `docs/build-plan.md` 3.7 and goes further than the UTM tags planned there. CRM, Claritia and Arrowsterr matching are the rest of M7.

"Identified" means the website told us who is signed in, or their checkout did. PulseARR never tries to work out who an anonymous visitor is. On the plan with Companies, a team can also see which business a visitor came from (`docs/plans.md`).

---

## 1. The script

`public/js/pulse.js`, on the team's own website. Settings → Website gives the code to copy.

- Sends page views (page changes inside an app included), goals and identifies to `/api/collect`. When the server asks (`COLLECT_MORE`), it also sends how long each page was on screen and clicks on links to other websites (`docs/analytics-plan.md`, release 1).
- `?pulsearr=ignore` on any page leaves that browser out, and `?pulsearr=count` counts it again.
- Cookies on the team's own domain, shared by its subdomains: `pulsearr_visitor_id` (a random id, a year), `pulsearr_visit` (this visit and where it came from, until 30 minutes after the last page) and `pulsearr_person` (a short hash, so a second person signing in on the same browser becomes a new visitor).
- `pulsearr("identify", { user_id, email, name, ... })` names the visitor. The same `user_id` on two browsers makes one person.
- `pulsearr("goal", "trial_started", { plan: "pro" })`, or `data-pulsearr-goal="demo_clicked"` on a button.
- `pulsearr("reset")` on sign-out.
- `data-consent="wait"` stores and sends nothing until `pulsearr("consent")`. `pulsearr("revoke")` forgets.
- Every event has its own id and is sent up to three times, so a bad connection neither loses nor doubles it. Each one also carries the visit's first page and source, so events can arrive in any order.
- Silent on localhost and in automated browsers.

**The one exception to "no technical setup":** no sign-in can put a script on someone's website, so this step hands the job to the person's AI agent or walks them through it.

The code, the guides and the agent's prompt are in `src/components/installGuides.ts`, tested in `tests/install.test.ts`:

- **AI agent:** a prompt that covers every shared head, names, sign-out, Stripe, cookie consent and the Content Security Policy, and asks the agent to publish only when told. It can be copied, or opened in Claude Code (`claude-cli://open?q=`, 5,000 letters at most) and Grok Build, formerly Cursor (`cursor://`, an address of 8,000 at most). Neither sends it without the person. PulseARR calls no AI for this.
- **By hand:** any website, Next.js, WordPress, Webflow, Framer, Shopify, Squarespace, Wix and Google Tag Manager. Menu names come from each company's help pages, checked on December 23, 2026.
- **React and Next.js** get plain script tags. With `next/script`, an identify sent as the page opens was lost in a test build. An element with `id="pulsearr"` would also hide the function, because browsers make ids global.
- **Tag Manager** gets a script that adds the tag, because Tag Manager removes `data-site` from a plain one.

## 2. What is kept

- Paths without their query strings. Emails, ids and long tokens inside a path become `:email`, `:id` and `:token`. The referrer is cut to its website.
- Campaign tags: `utm_source`, `utm_medium`, `utm_campaign`, `ref`, `source`, `via`. Ad click ids only mark a visit as Paid; their values aren't stored.
- Never the visitor's address. With Companies on, it's also sent to MoltSets to find the business behind it (`docs/plans.md`, section 3). It gives a two-letter country and whether it belongs to a rented server, looked up in files on our own server, and a salted hash of it counts for the rate limit.
- Events 90 days for anonymous visitors and 13 months for identified ones. Anonymous visitors 13 months. Identified people, and anyone tied to a customer, stay with their first source until they're deleted. The worker clears the rest daily (`visits.prune`).
- An owner or admin can delete a visitor, a person or a whole website, and the rows really go.

## 3. Matching to Stripe

`link_customer()` runs after every rebuild of a customer's MRR and whenever a visitor is named. It works from scratch each time, so repeats and wrong order end the same.

1. **By checkout:** `pulsearr_visitor_id` in the metadata of the Stripe customer or subscription.
2. **By email:** a person with the customer's email, or whose `user_id` is the Stripe customer id.

The visitor's page says which one it was. Nothing is guessed from company domains or names.

**Credit goes to the first visit** of that person's first browser. A customer who existed before that visit is still shown with their visits, marked "Customer before first visit", and their revenue counts under Unknown.

**What to know about trust:** the script runs in the visitor's browser, so someone could send a made-up email or user id. That can put a wrong visitor on a customer, or a wrong channel. It can't change MRR, and it shows nothing to the sender. Checkout matches set on the team's server are the stronger ones, and they win over an email.

## 4. Database (`011_visitors.sql`)

| Table | Holds |
|---|---|
| `sites` | One per website: its public key, domain, last event, and when it last went over the daily limit |
| `site_people` | One per identified person |
| `site_visitors` | One per browser: first and latest source, visits, page views, device |
| `site_events` | Page views, goals and identifies, once each |
| `site_visitor_days` | The days each visitor came (`012_overview.sql`) |
| `site_customers` | Which visitor a Stripe customer was, how it was matched, and whether they came before the visit |

Members read their workspace's rows, and only the server writes. Limits: 300 events a minute per address and 50,000 a day per website, or a quarter of the plan's month when that's more. A website over its limit says so in Settings, because the events after it weren't counted.

## 5. Screens

- **Visitors** (`/visitors`): people and anonymous browsers, latest first; all, identified or customers; search by name, email or user ID. Someone anonymous goes by a made-up name and an animal's face, such as "Calm Otter" (`src/components/critters.ts`). Both come from the visitor's random id alone, so they're the same everywhere, can be searched for (`015_visitor_names.sql`), and go away once the visitor is identified. `?source=` keeps one first source.
- **A visitor** (`/visitors/[id]`): MRR, first source, the Stripe customer and how it was matched, details, browsers, and the journey with Stripe's events in it.
- **Channels** (`/channels`): visitors, identified, new customers, new MRR, churned MRR and MRR by channel, source, campaign or first page. Every customer is in exactly one row, so the MRR columns add up to Revenue's. Visitors shows "—" for ranges older than the days still kept.
- **Channels, Who stays** (`?view=stays`, `channel_quality()` in `031_channel_quality.sql`): everyone who ever started paying, over their first 1, 3, 6 or 12 months. Each customer is counted from its own first day, and only once it started that long ago. Still paying is on that day, MRR kept is that day's MRR against the first, and worth is one customer's MRR added up by the day. That's what the subscriptions were worth, before refunds and Stripe's fees. The best channel comes first. Under 5 customers a channel is marked "Few customers" and comes after. It opens on 3 months, or on 1 while fewer than two channels have 5 customers that old.
- **Settings → Website:** add, status, code, delete.

## 6. Tests

- `tests/visits.test.ts`: sources, what's dropped for privacy, the route, and the script in a small fake browser (lost connection, second person, consent, a page left open).
- `tests/db/visitors.test.ts`: events twice, out of order and fifty at once; matching whichever side arrives first; Channels against Revenue's own numbers; paging; deleting; clearing old rows.
- `tests/db/visitors.test.ts` also covers the Overview: days counted once, midnight, money equal to Revenue's, one website of two, the goal, and feed links that survive a rebuild.
- `tests/overview.test.ts`: every sentence and number on the Overview and the big moments.
- `tests/db/visitors_leaks.sql`: one workspace never reads or changes another's.

## 7. Running cost

An estimate: 30,000 page views and 10,000 visitors a team each month, one in ten identified. Sizes were measured on 57,102 events (364 bytes an event and 759 bytes a visitor on disk, plus 4 for the country), and on 194,905 visitor days (163 bytes each). Put real traffic in `scripts/cost-model.mjs` once beta teams have the script.

| Item | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Server (the one already counted) | $0 | $0 |
| Backups of visits on Backblaze B2 | $0.41 (check) | $3.99 (check) |
| Backups of the days visitors came, for the Overview (section 8) | $0.11 (check) | $1.19 (check) |
| Claude (nothing calls it here) | $0 | $0 |
| **This part of M7 adds** | **$0.52 a month** | **$5.18 a month** |

**Disk is the thing to watch.** Visits take about 8.9 GB in the database and 13 GB in local nightly dumps at Beta, on the shared server. At Growth it's about 89 GB and 133 GB, more than a KVM 4's 200 GB (check). Lowering the backup's `KEEP_DAYS` from 14 to 3 before Growth brings the dumps to about 29 GB. B2 still keeps 90 days.

## 8. The Overview (`012_overview.sql`)

`/overview` is the first screen after sign-in. The old dashboard is `/revenue`, and links to `/dashboard` still open it.

- **Otto's line:** the source with the most new MRR in the range, leaving out Direct and Unknown. It's a fixed sentence filled with counted numbers, so no AI writes it. When something stands in the way (Stripe stopped, no website, no visit yet), he says that first.
- **Four numbers:** visitors, new MRR, conversion rate (new customers over visitors) and new MRR per visitor. The two rates count from the first tracked day, so adding the script yesterday doesn't make them look huge. A change shows "—" when the window before wasn't fully tracked.
- **Visitors and new MRR:** two charts on the same days, visitors as a pale line and new MRR as blue bars, with the highest day of each written on it.
- **30-day goal:** new MRR across every website in the last 30 days. Owners and admins set, change and delete it.
- **Website picker:** shows with two or more websites, here and on Visitors and Channels. With one picked, only customers first seen on it count.
- **Big moments** (`/feed/[id]`): a new or canceled customer on its own, with where they came from or the reason they gave Stripe. The Overview opens on the newest new customer once per browser. Cancels never open by themselves.

**"Visitors" means everyone who came in the range**, once each. A visit counts on the day it started (UTC). `site_visitor_days` keeps one small row per visitor and day for 13 months, and the Overview and Channels both count from it.

## 9. Breakdowns and filters (`013_breakdowns.sql`)

Under the Overview's charts: Sources (source, channel, campaign), First pages, Countries with a small map, and Devices (device, browser, system). Every row has its visitors and the new MRR they brought, most money first.

- **The rows add up.** `breakdown()` puts each customer in one row, so a card's total is the Overview's own number, with or without filters. The tests check all eight against nine sets of filters. Customers no visit was seen for are their own row, "No visit seen".
- **Pressing a row filters the whole Overview** to visitors like it. Filters add up, stay in the address (`?country=DE&device=Phone`) and show as buttons that take them off again. The 30-day goal counts everyone, so it hides while a filter is on.
- **Sources, campaigns and first pages** are the first ones a visitor had, as on Channels. **Country and device** are the latest known.
- **Countries** come from DB-IP Lite (`scripts/geo.mjs`, fetched with each image build; CC BY 4.0, so the card links to them). If the download fails, the build goes on and new visitors read "Unknown" until the next one. `geo` in `/api/health/setup` says whether the files are there. Visitors from before this part have no country until they come back.
- **Rented servers:** a browser on Amazon, Google Cloud, Hetzner and the like (`HOSTING` in `src/lib/network.ts`) is almost always a bot, so it isn't counted, unless someone has signed in there. A person using a VPN that runs on one of these isn't counted either until they sign in.
- **Speed**, with 130,000 visitors and 195,000 visitor days: 0.15 s for a filtered month and 0.3 s for a filtered year.
- **Cost:** a few bytes a visitor, so about $0.01 a month more at Beta and $0.03 at Growth (section 7). The two files take 18 MB of memory.

Borrowed from Umami and FounderData, both MIT: see `THIRD_PARTY_NOTICES.md`.

## 10. Setup (`/setup`)
Pages under `src/app/(app)/setup`, one frame (`src/components/Setup.tsx`), and what they decide in `src/components/setupState.ts`.

| Page | Steps |
| --- | --- |
| `/setup` | The list: name, Stripe, website, goal, team, each with where it stands |
| `/setup/workspace` | The name |
| `/setup/stripe` | What is read, then Stripe's own approval page, then the import as it counts. Stripe sends the person back here, with `?error=` when it didn't work |
| `/setup/website` | Address, script (by an AI agent, or by hand with a guide for each website builder), first visit (with what to check when none arrives), names and customers |
| `/setup/goal` | Three suggestions from the last 30 days, or any amount |
| `/setup/team` | Emails and a role, then a look before the invites go out |
| `/setup/key` | The fallback: a read-only key, with the permissions it needs by Stripe's names. The check tries each one, so a key that is short of one is told which |

While a website waits for its first visit, `useSites` reads the list every 5 seconds with the tab showing, and stops when the visit lands. Nothing new is stored: the steps come from the sources, websites, goal, members and invites already there. Added running cost: $0 a month.

## 11. Not in this part
- Identify from the team's server, with a secret key.
- Last-touch credit. The latest source is stored, so it can be added without new data.
- Websites on two different domains as one visitor.
- Cities and regions. The city file needs about 125 MB of memory, and the web container has 512 MB in all.
- Funnels, session replay, a live visitor map and ad costs.
- Matching to Omniscient, HubSpot, Claritia and Arrowsterr.
