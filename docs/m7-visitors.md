# M7, part 1: Visitors and channels

Written December 22, 2026. This part of M7 shows who visits a team's website, gives them a name when they sign up, ties them to their Stripe customer when they pay, and adds up MRR by where customers first came from. It covers the "small script" in `docs/build-plan.md` 3.7 and goes further than the UTM tags planned there. CRM, Claritia and Arrowsterr matching are the rest of M7.

"Identified" means the website told us who is signed in, or their checkout did. PulseARR never tries to work out who an anonymous visitor is.

---

## 1. The script

`public/js/pulse.js`, on the team's own website. Settings → Website gives the code to copy.

- Sends page views (page changes inside an app included), goals and identifies to `/api/collect`.
- Cookies on the team's own domain, shared by its subdomains: `pulsearr_visitor_id` (a random id, a year), `pulsearr_visit` (this visit and where it came from, until 30 minutes after the last page) and `pulsearr_person` (a short hash, so a second person signing in on the same browser becomes a new visitor).
- `pulsearr("identify", { user_id, email, name, ... })` names the visitor. The same `user_id` on two browsers makes one person.
- `pulsearr("goal", "trial_started", { plan: "pro" })`, or `data-pulsearr-goal="demo_clicked"` on a button.
- `pulsearr("reset")` on sign-out.
- `data-consent="wait"` stores and sends nothing until `pulsearr("consent")`. `pulsearr("revoke")` forgets.
- Every event has its own id and is sent up to three times, so a bad connection neither loses nor doubles it. Each one also carries the visit's first page and source, so events can arrive in any order.
- Silent on localhost and in automated browsers.

**The one exception to "no technical setup":** no sign-in can put a script on someone's website, so this step is a copy and paste.

## 2. What is kept

- Paths without their query strings. Emails, ids and long tokens inside a path become `:email`, `:id` and `:token`. The referrer is cut to its website.
- Campaign tags: `utm_source`, `utm_medium`, `utm_campaign`, `ref`, `source`, `via`. Ad click ids only mark a visit as Paid; their values aren't stored.
- Never the visitor's address: only a salted hash, for the rate limit.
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

Members read their workspace's rows, and only the server writes. Limits: 300 events a minute per address and 50,000 a day per website. A website over its limit says so in Settings, because the events after it weren't counted.

## 5. Screens

- **Visitors** (`/visitors`): people and anonymous browsers, latest first; all, identified or customers; search by name, email or user ID. `?source=` keeps one first source.
- **A visitor** (`/visitors/[id]`): MRR, first source, the Stripe customer and how it was matched, details, browsers, and the journey with Stripe's events in it.
- **Channels** (`/channels`): visitors, identified, new customers, new MRR, churned MRR and MRR by channel, source, campaign or first page. Every customer is in exactly one row, so the MRR columns add up to Revenue's. Visitors shows "—" for ranges older than the days still kept.
- **Settings → Website:** add, status, code, delete.

## 6. Tests

- `tests/visits.test.ts`: sources, what's dropped for privacy, the route, and the script in a small fake browser (lost connection, second person, consent, a page left open).
- `tests/db/visitors.test.ts`: events twice, out of order and fifty at once; matching whichever side arrives first; Channels against Revenue's own numbers; paging; deleting; clearing old rows.
- `tests/db/visitors.test.ts` also covers the Overview: days counted once, midnight, money equal to Revenue's, one website of two, the goal, and feed links that survive a rebuild.
- `tests/overview.test.ts`: every sentence and number on the Overview and the big moments.
- `tests/db/visitors_leaks.sql`: one workspace never reads or changes another's.

## 7. Running cost

An estimate: 30,000 page views and 10,000 visitors a team each month, one in ten identified. Sizes were measured on 57,102 events (364 bytes an event and 759 bytes a visitor on disk), and on 194,905 visitor days (163 bytes each). Put real traffic in `scripts/cost-model.mjs` once beta teams have the script.

| Item | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Server (the one already counted) | $0 | $0 |
| Backups of visits on Backblaze B2 | $0.40 (check) | $3.96 (check) |
| Backups of the days visitors came, for the Overview (section 8) | $0.11 (check) | $1.19 (check) |
| Claude (nothing calls it here) | $0 | $0 |
| **This part of M7 adds** | **$0.51 a month** | **$5.15 a month** |

**Disk is the thing to watch.** Visits take about 8.5 GB in the database and 13 GB in local nightly dumps at Beta, on the shared server. At Growth it's about 85 GB and 133 GB, more than a KVM 4's 200 GB (check). Lowering the backup's `KEEP_DAYS` from 14 to 3 before Growth brings the dumps to about 29 GB. B2 still keeps 90 days.

## 8. The Overview (`012_overview.sql`)

`/overview` is the first screen after sign-in. The old dashboard is `/revenue`, and links to `/dashboard` still open it.

- **Otto's line:** the source with the most new MRR in the range, leaving out Direct and Unknown. It's a fixed sentence filled with counted numbers, so no AI writes it. When something stands in the way (Stripe stopped, no website, no visit yet), he says that first.
- **Four numbers:** visitors, new MRR, conversion rate (new customers over visitors) and new MRR per visitor. The two rates count from the first tracked day, so adding the script yesterday doesn't make them look huge. A change shows "—" when the window before wasn't fully tracked.
- **Traffic and money:** visitors over new MRR on the same days, with the best day in yellow.
- **30-day goal:** new MRR across every website in the last 30 days. Owners and admins set, change and delete it.
- **Channel league:** the four sources with the most new MRR.
- **Website picker:** shows with two or more websites, here and on Visitors and Channels. With one picked, only customers first seen on it count.
- **Big moments** (`/feed/[id]`): a new or canceled customer on its own, with where they came from or the reason they gave Stripe. The Overview opens on the newest new customer once per browser. Cancels never open by themselves.

**"Visitors" means everyone who came in the range**, once each. A visit counts on the day it started (UTC). `site_visitor_days` keeps one small row per visitor and day for 13 months, and the Overview and Channels both count from it.

## 9. Not in this part
- Identify from the team's server, with a secret key.
- Last-touch credit. The latest source is stored, so it can be added without new data.
- Websites on two different domains as one visitor.
- Countries, pages and devices on the Overview, with filters across the cards.
- Funnels, session replay, a live visitor map and ad costs.
- Matching to Omniscient, HubSpot, Claritia and Arrowsterr.
