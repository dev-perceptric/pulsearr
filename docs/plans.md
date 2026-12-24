# Plans and Companies

Written December 23, 2026. Two plans, priced by how many events a team's websites send in a month. The second one also names the companies that visit. Both are built and both are **off** until the settings in section 6 are filled in.

The prices are in one place, `src/lib/plans.ts`. The pricing page, Settings → Plan and what Stripe charges all read it.

| Events a month | Analytics | Analytics + Companies | Companies named a month |
|---|---|---|---|
| 10,000 | $9 | $29 | 500 |
| 100,000 | $19 | $49 | 2,000 |
| 200,000 | $29 | $69 | 4,000 |
| 500,000 | $49 | $99 | 10,000 |
| 1,000,000 | $69 | $149 | 20,000 |

A year costs 20% less, in whole dollars a month, and is paid at once.

---

## 1. What the pricing page promises, and where it's kept

The full feature list on the homepage and the pricing page is `homepage/features.ts`. Add a line once a feature works, and take it out when the feature goes.

| Promise | Where |
|---|---|
| 14 days free, no card, everything included | `start_trial()`, the first time a workspace is opened with billing on |
| An event is a page view, a goal or a sign-in | `collect()` adds one to `usage_months`, once per event however often it's sent |
| Over the limit we keep counting and write to you | Nothing is turned away. `due_plan_emails()` tells the owner once per month and size |
| A company counts only when it's found | `take_company()` adds one to the month for each new company, once |
| Europe starts off | `workspaces.companies_europe`, false until an admin turns it on. A visitor whose country we don't know counts as Europe |
| Switch or cancel any time | Stripe's own page. A change is charged or credited right away |
| The first payment back within 14 days | By hand, in Stripe |

The one thing that does turn events away is the flood limit: 50,000 a day for a website, or a quarter of the month's events when that's more. It protects the server from a broken or hostile script.

## 2. How billing works

`src/lib/billing.ts`. PulseARR charges on its own Stripe account, with its own key. The key that reads customers' Stripe accounts (`STRIPE_SECRET_KEY`) belongs to another account and isn't used here.

- **Products and prices are made by the code** the first time someone picks a plan. Each price's name carries its amount (`pulsearr_companies_100000_month_4900`), so a new price never changes what someone already pays.
- **Picking a plan** opens Stripe's Checkout. During a trial the card is taken, and the first payment is on the day the trial ends.
- **Changing a plan** opens Stripe's own confirm page, which shows the amount before anything is charged.
- **Canceling, cards and invoices** are on Stripe's customer portal, behind "Manage billing".
- **What Stripe says is read again each time.** A webhook only tells us which customer changed, and `syncCustomer()` asks Stripe for that customer's subscriptions. Late, repeated and out-of-order webhooks end the same.
- **A failed payment** keeps the workspace open while Stripe tries again. After Stripe gives up, the plan ends.
- **When a trial or plan ends**, the screens ask for a plan. Settings stay open, visits are still counted, and nothing is deleted.
- **A workspace that still pays can't be deleted** until the plan is canceled, so nobody is charged for something they can't open.

With billing off, every workspace has everything and no screen mentions plans.

## 3. How a company is named

1. A new visitor's first page view reaches `/api/collect`. The website gets its answer at once.
2. The app then checks whether this visitor may be looked up: the plan has Companies, the workspace turned it on, the visitor isn't in Europe (unless that's on too), isn't on a rented server, and the browser doesn't say no (Global Privacy Control or Do Not Track).
3. If nobody asked about that network in the last 30 days, the address goes to MoltSets, which answers with a company's website or nothing. Only a salted hash of the address is stored, for 30 days.
4. A worker job asks for the names, industries and sizes of new companies, 25 at a time.

The address itself is never stored. Two visitors arriving at once from one network ask once.

**The score** is in `company_points()`. Points halve every 14 days, each sign has a most it can give, and a company's score stops at 100. From 60 it shows as "Ready to buy", from 30 as "Interested".

| Sign | Points | Most |
|---|---|---|
| Asked for a demo or a call (a goal's name) | 30 | 60 |
| Reached another goal | 20 | 40 |
| Opened a demo page | 15 | 45 |
| Looked at pricing | 12 | 36 |
| Another person came | 10 | 20 |
| Read a comparison page | 8 | 16 |
| Came back on another day | 6 | 18 |
| Came from an AI answer | 3 | 3 |
| Read another page | 1 | 10 |

**Watching** a company sends its watcher one email a day at most when it comes back.

MoltSets' terms don't let a product's customers pull its data out, so there's no export, and the list stops at 1,000 rows.

## 4. Database (`016_plans.sql`)

| Table | Holds |
|---|---|
| `workspace_plans` | The trial, the plan and what Stripe last said. No row means everything is open |
| `usage_months` | Events and companies in each calendar month (UTC) |
| `company_months` | Which companies were counted in a month, so none counts twice |
| `company_profiles` | A company's name, industry, size and place. Shared by every workspace, with no visitor in it |
| `company_networks` | Which company a network belongs to, by a salted hash, for 30 days |
| `site_companies` | A workspace's own companies |
| `company_watchers` | Who watches what |

Only the server reads these tables. The screens go through functions that check who's asking.

## 5. Tests

- `tests/billing.test.ts`: every price, double clicks, late and forged webhooks, plan changes, against a pretend Stripe.
- `tests/companies.test.ts`: which addresses are looked up, MoltSets being busy or down, and a browser that says no.
- `tests/db/plans.test.ts`: counting at once and twice, limits told once, companies counted once, the score, and one workspace never seeing another's.
- `tests/pricing.test.ts` and `tests/terms.test.ts`: the pages say what the code does.

Not tested yet: a real payment on the live Stripe account, and how many real visitors MoltSets can name.

## 6. Turning it on

Do these in order. Companies can wait while Analytics goes on sale. Until `COMPANIES=on` is set, Settings → Plan only offers Analytics, so the pricing page and the pages that name MoltSets should stay unpublished until then.

1. **MoltSets says yes in writing.** Its terms can exclude products where the lookup is a main feature, so ask support@moltsets.com whether PulseARR can show company names to its own customers.
2. **Publish the pricing, terms and privacy pages,** with `EFFECTIVE` in `homepage/privacy.ts` at least 30 days ahead. **Email every account holder the same day.** The current terms promise 30 days' notice of fees and of a new company that handles data.
3. **Stripe, on PulseARR's own account.** Make a restricted key with write access to Products, Prices, Customers, Checkout Sessions and Customer portal, and read access to Subscriptions. Add a webhook to `https://app.pulsearr.com/api/billing/webhook` with `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`.
4. **After the 30 days**, add `STRIPE_BILLING_SECRET_KEY` and `STRIPE_BILLING_WEBHOOK_SECRET` to `pulsearr-web`. Every workspace's 14-day trial starts the next time someone opens it.
5. **Add `MOLTSETS_API_KEY` and `COMPANIES=on`** to `pulsearr-web` and `pulsearr-worker`. Then set `COMPANIES_OUT` in `homepage/features.ts` to true, so the homepage stops saying "Coming soon", and publish the homepage again.
6. Look at `/api/health/setup`: `billing` and `companies` are true.

**Merging doesn't publish the website.** pulsearr.com is served from Hostinger's web hosting, where the pages are uploaded by hand. The server at 149.56.19.140 also gets every version of `site/` from `main`, so don't point pulsearr.com's DNS at it until step 2 is done. The homepage can be published on its own before then: it shows the new prices, says the beta is free and marks Companies as coming soon. The pricing, terms and privacy pages in `main` wait for step 2.

**Turning billing off again** opens every screen. A workspace that already has a plan or a trial keeps its row, so its monthly number of companies still holds. Delete the rows in `workspace_plans` to clear that too, after canceling the subscriptions in Stripe.

## 7. Running cost

| Item | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| MoltSets: 3 in 10 teams with Companies, 1,400 records each (check) | $27.00 | $97.00 |
| Server, emails, Claude | $0 | $0 |
| **Adds** | **$27.00 a month** | **$97.00 a month** |

The 1,400 is an estimate: 10,000 visitors a month, 7,000 networks nobody asked about lately, and 15% of those a company's. Beta uses 97% of the $27 plan's weekly records, so a few busy websites would already need the $97 one. Put real numbers in `scripts/cost-model.mjs` after the first month.

At these prices a team pays $29.19 a month on average, against $61.00 with the earlier plan in `docs/build-plan.md`.

## 8. Not built

- Funnels, and counting without cookies.
- Companies in the public demo.
- Customers connecting a lookup account of their own.
