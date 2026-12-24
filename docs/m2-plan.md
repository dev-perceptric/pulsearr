# M2: Customers and segments

Written December 24, 2026. M1 tells you what your revenue did. M2 shows you who was behind it: every customer with their own page, and how well each month's signups stick around. It builds on the MRR days, movements and feed that M1 already keeps, so nothing new is read from Stripe.

This first part covers customers and cohorts. Section 5 lists what's left. The build plan also puts goals in M2, and the 30-day new MRR goal on Overview already covers that for now.

---

## 1. Customers

**The list** (`/customers`) has every customer, with search (name, email or customer ID), a status filter and a sort. All three live in the address, so you can share or bookmark a view. The total at the top covers every match, including the ones further down the list.

Each customer gets one status, the first that fits:

| Status | When |
|---|---|
| Past due | A subscription is past due or unpaid. It still counts in MRR for its first 30 days late, as in M1. |
| Active | MRR above 0. |
| Paused | A subscription is paused. |
| Trialing | A subscription is on trial. |
| Free | A live subscription that adds no MRR, such as a 100% coupon. |
| Canceled | They had MRR before. |
| None | They never had MRR and have no live subscription. |

The "Paying" filter is everyone with MRR above 0, whatever their status, so its total always matches Active customers on Revenue.

**Export** downloads every match as a CSV file (a plain table that opens in any spreadsheet). A name that starts like a formula, such as `=SUM`, is made safe first, because a spreadsheet would otherwise run it.

**One customer** (`/customers/[source]/[customer]`) shows their MRR now, what they've paid, the day their first MRR began, their MRR over time, subscriptions and activity. It also shows what first brought them to your website and links to their visits, when the website script has matched them. Names in the feed and in the metric tables link here.

"Total paid" is captured payments less refunds. Someone who paid in two currencies sees two amounts, since adding them up would need an exchange rate and the total would no longer be exact.

## 2. Cohorts

A cohort is the group of customers whose first MRR began in the same calendar month. `/cohorts` has one row per group, and each cell says how much of the group was left at the end of that month, by customers or by MRR, over 6, 12 or 24 months.

- Month 0 is the month they joined. It can be under 100% when someone joins and leaves in the same month.
- A customer who comes back counts again in their first group, so a row can go up.
- By MRR, a cell can pass 100% when the customers who stayed now pay more.
- The month still running is counted as of today. The "All" row leaves it out, so a half-finished month never pulls the average down.

## 3. Data and tests

Migration `018_customers.sql` adds the read functions, and `019_demo_customers.sql` adds the same reads to the public demo. The reads run as the person asking, so row level security (the database's own check on who can see which rows) decides what comes back. The list and a customer each come back as one value, which keeps the API's 1,000-row limit from cutting an export short.

- `tests/db/customers.sql`: hand-worked answers for statuses, totals, paging, plans, payments, website matches and cohorts, and the leak checks (another member, an outsider, nobody signed in).
- `tests/customers.test.ts`: the CSV file, MRR over time, and cohort rows that arrive in any order.
- `tests/db/demo.test.ts`: in the demo, paying customers and their MRR match Revenue, and no other workspace's customer can be read.

Timed on a local database with 10,000 customers in one workspace: a page of the list took about 0.2 seconds, one customer 0.2, 24 months of cohorts 0.1 and a full export 1.9.

## 4. Running cost

These are reads on the server M0 already runs, and no paid service is called.

| Item | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Server (same as M1) | $0 | $0 |
| Claude (nothing calls it in M2) | $0 | $0 |
| **M2 adds** | **$0 a month** | **$0 a month** |

The running total stays where `docs/costs.md` has it.

## 5. Not built yet

- Segments: saved filters by plan, country, price or customer details, used across every metric.
- Goals for more than new MRR, such as churn or total MRR by a date.
- Trial metrics and cash metrics (money received, fees and refunds).

Segments are the best next step, since every screen here gets more useful once you can narrow it to one kind of customer. Thanks for reading, and enjoy the build.
