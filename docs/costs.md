# Running cost

What PulseARR adds to the monthly bill, from `scripts/cost-model.mjs`. Change `PRICES` or `USAGE` there, run `npm run costs`, and update this page with the new output. Last run: December 28, 2026.

Stages: Beta is 50 teams, Growth is 500 teams. Every number is a monthly total. A price marked "check" couldn't be confirmed on the vendor's own page.

## Usage behind the numbers

Per team per month: 30 morning briefs, 40 Ask questions, 4 alert reasons, 4 cancel summaries, 20 matching checks, 4 forecast notes, 400 emails, and 80 texts for the half of teams that turn SMS on. PostHog: 500 events a team in M0, 4,000 once the metric screens ship. Backups: about 1 GB on B2 at Beta and 20 GB at Growth. Website visits (M7): an estimated 30,000 page views and 10,000 visitors a team, one in ten identified, and 1.3 days with a visit a visitor.

## M0 Foundation

| Item | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Server: the shared KVM 2 at Beta (already paid), its own KVM 4 at Growth | $0 | $12.99 (check) |
| Backups on Backblaze B2 | $0.01 (check) | $0.12 (check) |
| Email through Claritia (sign-in codes and invites, counted in M3) | $0 (check) | $0 (check) |
| PostHog (inside the free 1M events) | $0 (check) | $0 (check) |
| Claude (nothing calls it in M0) | $0 | $0 |
| Domain pulsearr.com ($20 a year) | $1.67 (check) | $1.67 (check) |
| **M0 total** | **$1.67, about $3 with each line rounded up** | **$14.78, about $16 with each line rounded up** |

`docs/m0-plan.md` section 6 and the M0 row of `docs/build-plan.md` use the rounded-up figures ($3 and $16).

## What each milestone adds

| Milestone | Beta | Growth | Note |
|---|---|---|---|
| M0 Foundation | $1.67 | $14.78 | Shared VPS at Beta. The KVM 4 at Growth is the move to PulseARR's own server. |
| M1 Stripe metrics core | $0 | $60.00 | PostHog beyond the free events ($50, check) and a paid currency rates plan ($10, check). |
| M2 Customers and segments | $0 | $0 | Same server. |
| M3 Reports and alerts | $2.00 | $20.00 | Email through Claritia, our own service, on Amazon SES at $0.10 per 1,000 (check): 20,000 emails at Beta and 200,000 at Growth. The weekly email is about 13 of each team's 400, so it adds under $1 of that. |
| M4 Pulse AI analyst | $63.90 | $639.05 | Briefs on Haiku ($0.0019 each), Ask on Sonnet ($0.0304 a question), alert reasons on Haiku. |
| M5 Recover | $16.60 | $166.00 | Twilio SMS at $0.0083 a text, before carrier fees (check). |
| M6 Cancel flow | $4.80 | $48.00 | Weekly cancel summaries on Sonnet. |
| M7 Revenue by source | $0.98 | $9.77 | Backups of website visits on B2 ($0.53 and $5.27, check; `docs/m7-visitors.md`), of the public demo (under $0.01, `docs/demo.md`) and unsure matches checked on Haiku ($0.45 and $4.50, not built yet). |
| Plans and Companies | $27.00 | $97.00 | MoltSets company names for 3 in 10 teams, 1,400 records each: 21,000 a month at Beta (the $27 plan) and 210,000 at Growth (the $97 one). Check; `docs/plans.md` section 7. |
| Explore, Pages, time on page, language and links | $0 | $0 | Same server. Time is one more small request a page view, about 1.5 million a month at Beta and 15 million at Growth, and two bytes on a row we already keep. The two indexes Pages reads by add about 0.4 GB at Beta and 4 GB at Growth, and clicks on links to other websites about 0.1 GB and 1 GB (`docs/analytics-plan.md`, release 1). |
| Who stays, on Channels | $0 | $0 | Same server: under a second with 10,000 customers and 130,000 visitors, asked when someone opens it (`docs/m7-visitors.md`). |
| Free plan | $0 | $0 | Same server: at most 2,500 events a team before it picks a plan, about 1 MB each, and no company names (`docs/plans.md`). Visits after that are still counted. |
| MCP server | $0 | $0 | People's own AI apps pay for the AI; calls run on the same server (`docs/mcp.md`). |
| M8 More billing sources | $0 | $0 | Same server. |
| M9 Forecast and Benchmarks | $6.00 | $60.00 | Forecast notes on Sonnet. |

## Total with every milestone shipped

| | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Exact | $122.96 | $1,114.60 |
| Each line rounded up (as in `docs/build-plan.md` section 7) | about $128 | about $1,119 |

At Growth, revenue is $14,595 a month (an average of $29.19 a team at the prices in `src/lib/plans.ts`) against $1,115 in running cost. Stripe's fees on PulseARR's own plans add about $573 (check).

## Open points
- The M1 row of the milestones table in `docs/build-plan.md` still says $0 / $0. The model puts PostHog and currency rates in M1 ($0 / $60).
- The Growth server is one KVM 4 (`docs/m0-plan.md`). Check its memory again before Growth, once M1's backfills and M4's Ask run on it.
- Website visits need disk: about 22 GB at Beta (8.9 in the database, 13 in local dumps) on the shared server, and about 222 GB at Growth, more than a KVM 4's 200 GB (check). Lower the backup's `KEEP_DAYS` to 3 before Growth, which brings it to about 118 GB.
