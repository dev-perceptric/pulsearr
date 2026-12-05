# PulseARR features roadmap

PulseARR is books and SaaS metrics in one place, for SaaS startups. AI labels the bank lines, the
dashboard stays live, you can ask questions in plain English, and month-end checks run on their own. Every screen uses
Bigcapital's existing styles and components (Blueprint and the app's SCSS), so new pages look like the rest of the app.

New PulseARR code goes in new folders where it can (`packages/server/src/modules/Pulse*`,
`packages/webapp/src/containers/Pulse*`), so pulling upstream Bigcapital changes stays easy.

## B0. The base (about 1 week)

- Fork, rebrand, switch off EE and Loops.
- Switch the AI assistant from OpenAI to Claude. It uses the Vercel AI SDK, so this means adding `@ai-sdk/anthropic` and changing the model provider. Use Claude Sonnet 5.5 for questions and Claude Haiku 5.5 for labeling.
- Add a `PulseAI` gateway that every model call goes through. It keeps a cache (the same question on the same data never calls the model twice) and per-company monthly limits, the same idea as the old `askClaude()`.
- Deploy to OVH (section 7) and retire Lotus.

Done when: PulseARR runs at app.pulsearr.com, sign-up, the 15-day trial, a bank connection and an invoice all work, and the Ask chat answers with Claude.

## B1. Stripe connect and sync (1 to 2 weeks)

- One click "Connect Stripe" through the PulseARR Stripe App. A pasted restricted key is the fallback, under Settings.
- First import of the account's history: customers, subscriptions, invoices, charges, refunds, disputes, balance transactions, payouts.
- Webhooks keep it current. The nightly check catches anything a webhook missed.
- Disconnect really deletes the Stripe rows.

Done when: the ported tests pass, including repeated and out-of-order webhooks, a lost job lease and a retry.

Status: built. Server in `packages/server/src/modules/PulseStripe`, page at Settings → Stripe, tests in
`packages/server/test/pulse-stripe.e2e-spec.ts`. The Stripe App needs uploading again (`stripe-app/README.md`).

## B2. Stripe into the books (about 2 weeks)

This is the biggest bookkeeping pain for SaaS companies, and the main reason to choose PulseARR.

- Every Stripe charge, fee, refund, dispute and payout becomes a correct journal entry through a "Stripe clearing" account.
- Each payout is matched to the deposit in the bank feed, so the bank reconciles in one click.
- Stripe fees go to a fees expense account, and refunds reduce revenue.
- Foreign currency charges use Stripe's own exchange rate.

Done when: for a test Stripe account, the Stripe clearing account balances to zero after every payout, and the totals match Stripe's own balance report to the cent.

Status: built. Turn it on at Settings → Stripe ("Stripe in your books"). It books one published journal for each day of
Stripe activity (in the company's time zone) and one for each payout (dated the day it reached the bank), and edits a
journal when a late Stripe change lands on its day. Amounts come from Stripe's balance transactions, which are already
in the balance currency at Stripe's own rate. The card checks each account against Stripe and the live Stripe balance.
Server in `PulseStripe/services/PulseStripeBooks.service.ts` and `PulseStripe/lib/books.ts`, tests in
`lib/books.spec.ts` and `packages/server/test/pulse-stripe.e2e-spec.ts`.

Limits for now: a Stripe balance in a currency other than the books' currency is not booked yet (the card says so).
Bigcapital's own Stripe payment links also post to Stripe Clearing, so a company using both counts those sales twice.

## B3. SaaS metrics (1 to 2 weeks)

- Port the MRR engine. Show MRR, ARR, net new MRR (new, expansion, contraction, churn, reactivation), customer churn, revenue churn, net revenue retention, ARPU and LTV.
- A home dashboard that puts these next to cash in the bank, burn and runway from the books.
- Customer pages with each customer's MRR history.

Done when: the numbers match the hand-checked fixtures, and the dashboard loads in under one second for 5,000 customers.

Status: built. The MRR engine from the old app is ported as it was (`PulseMetrics/lib/mrr`, exact fractions, 38 tests).
It builds each customer from the stored Stripe rows a few seconds after a Stripe change, everyone after an import and
every night, and the company's daily totals after that. The homepage now starts with SaaS metrics (MRR, ARR, net new MRR
by kind, customer and revenue churn, net revenue retention, ARPU, LTV, each with the change from the period before),
12 months of MRR, and cash in bank, burn and runway from the books. "Customers by MRR" in the sidebar lists customers,
and each customer page shows its MRR history, its MRR changes and its subscriptions. Charges in other currencies use the
European Central Bank's daily rates, loaded each afternoon. Server in `packages/server/src/modules/PulseMetrics`, pages
in `packages/webapp/src/containers/PulseMetrics`. Tests: `lib/mrr/mrr.spec.ts`, `lib/metrics.spec.ts` and
`packages/server/test/pulse-metrics.e2e-spec.ts`, which stores every fixture the way a Stripe sync does and checks each
movement to the cent, and loads the dashboard for 5,000 customers (about 35 ms a call locally).

## B4. Revenue recognition (about 2 weeks)

SaaS companies that sell annual plans must spread that revenue across the months it covers.

- When a customer pays for a year up front, PulseARR records the payment as deferred revenue, then moves one twelfth into revenue each month.
- This also handles plan changes partway through a term, refunds and cancellations.
- A deferred revenue report and a "waterfall" report show what revenue is still to come.
- This uses our own `PulseRevRec` schedule module, independent of the EE folder.

Done when: tests cover upgrades, downgrades, refunds, cancellations and leap years, and every month's revenue matches a hand-worked spreadsheet.

Status: built. `PulseRevRec/lib/schedule.ts` spreads each paid invoice line over the months it covers: a full month
counts as one share and a part month by its days, in exact fractions, rounded so each line adds up to the cent. Plan
changes come in as Stripe's proration lines and follow the same rules. A refund comes out of what is not earned yet, and
any part over that is taken off revenue on the refund day. A subscription that ends early earns the rest on its last
day. Credit a customer keeps on their balance after a downgrade is counted as owed until it is used. Tax stays out of
revenue, as in B2. The schedules are built from the stored Stripe rows a few seconds after a Stripe change, for everyone
after an import, and every night.

Turn it on in Settings → Stripe, under "Revenue recognition" (Stripe in your books must be on). PulseARR makes a
"Deferred Revenue" liability account. For each month once it ends, one journal moves the change in what customers are
owed between the Stripe sales account and Deferred Revenue. When the books start after the first invoice, an opening
journal brings in what was owed before. The card checks the Deferred Revenue balance against the schedules. Two
reports sit under "SaaS" in the sidebar: Deferred revenue (by customer, with when it will be earned, and month by
month) and Revenue waterfall (month billed against month earned).

Tests: `lib/schedule.spec.ts` runs the 13 hand-worked cases in `packages/server/test/fixtures/pulse-revrec` (annual,
mid-month starts, leap years, upgrade, downgrade with credit, refunds, cancellations, monthly plans, late payment) and
checks every month to the cent. `lib/posting.spec.ts` checks the journals, and
`packages/server/test/pulse-rev-rec.e2e-spec.ts` stores Stripe data the way a sync does, then checks the schedules,
both reports and the journals in the books.

## B5. AI bookkeeping (2 to 3 weeks)

- New bank lines run through the bank rules first.
- What the rules miss goes to Claude Haiku in batches, with the chart of accounts and the company's past labels. It suggests an account, a vendor and a confidence score.
- Lines above the confidence bar are labeled on their own. Lines below it wait in a review list. Nothing is posted that the user can't undo.
- When the user corrects the same kind of line twice, PulseARR offers to make a bank rule.

Done when: on a test set of 2,000 real-looking transactions, at least 85% get the right account, and no line below the bar is posted.

Status: built; the accuracy run is still to do. It needs an Anthropic API key. Server in
`packages/server/src/modules/PulseAiBooks`, page at Banking → AI bookkeeping. About half a minute after new bank lines
come in (one run for a whole bank feed sync), PulseARR runs the bank rules, then sends the lines they missed to Claude
Haiku in batches of 40. Each call holds the chart of accounts and up to 400 kinds of past labels (cached, so later
batches cost less), and the answer comes back in a fixed JSON shape. Each suggestion is checked: an account the line
can't go to is dropped, and when the company has labeled the same kind of line to one account at least twice, agreeing
with that raises the confidence and disagreeing caps it at 50%. Lines at or above the bar (90% to start, set on the
page) are labeled through Bigcapital's normal categorize. Every other line waits on the page, where the user accepts
or picks another account. Any labeled line can be undone, from the page or from the bank screen. Lines labeled or
undone on the bank screen update the page too. After two corrections of the same kind of line to the same account,
the page offers a bank rule ("description contains …").

Server settings: `ANTHROPIC_API_KEY` (required), `PULSE_AI_BOOKS_MODEL` (default `claude-haiku-5-5`),
`PULSE_AI_BOOKS_BATCH` (default 40), `PULSE_AI_BOOKS_BASE_URL` (leave empty).

Tests: `lib/lib.spec.ts` (line kinds, account checks, the prompt, the answer checks) and
`packages/server/test/pulse-ai-books.e2e-spec.ts` (19 cases with a stand-in for Claude: rules first, the bar, nothing
below it posted, undo, the bank screen, rule offers, retries). The accuracy test set is `PulseAiBooks/eval/dataset.ts`:
a 20-person SaaS company's bank and card lines for 2026, written the way bank feeds write them. January to June
(1,958 lines) are the past labels. July to December are the 2,000 test lines, 330 of them from vendors not in the past
labels. Run it with the real prompt and model:

```bash
cd packages/server && ANTHROPIC_API_KEY=... npx ts-node -T src/modules/PulseAiBooks/eval/run.ts
```

It prints how many lines got the right account and how many were posted below the bar, and writes a report to
`PulseAiBooks/eval/results/`.

## B6. Month-end close (1 to 2 weeks)

A close checklist with automatic checks:

- Bank lines still unlabeled.
- Accounts not reconciled.
- Expenses over $75 without a receipt.
- Stripe clearing not at zero.
- Revenue recognition not run for the month.
- Balances that look wrong (for example, a negative bank balance).

When every check passes, one click locks the month.

Status: built. Server in `packages/server/src/modules/PulseClose`, page at Accounting → Month-end close. Pick a month
(the last 12 are listed; it starts on the oldest month that has ended and is not locked). The six checks run against
the books as they stand on the month's last day:

- Bank lines: every bank line dated up to the end of the month is labeled (excluded and pending lines don't count).
- Reconciled: every bank and card account is reconciled through its last activity in or before the month.
- Receipts: every expense and every bank expense over $75 (in the company's currency) has a file attached. Bank
  transactions now take attachments like expenses do, and the page has an "Attach receipt" button on each one.
- Stripe Clearing: the account holds exactly what Stripe still held at the end of the month, from Stripe's own
  records (B2). Skipped when Stripe isn't in the books.
- Revenue recognition: Deferred Revenue equals what customers were owed at the end of the month (B4). Skipped when
  revenue recognition is off or the month is before the books start.
- Balances: no bank or cash account below zero, no card account with more paid than spent, no customer or vendor
  total below zero.

Each failed check lists what to fix (up to 50 items) with a link to it. When every check passes and the month has
ended, "Lock" sets Bigcapital's own transactions locking for everything up to the month's last day, so nothing dated
in it can be added, changed or deleted. The checks run again on the server before it locks. The last locked month can
be opened again: the lock goes back to where it was before. If months before were never locked, the checks cover
everything since the last lock.

The Stripe books and revenue recognition jobs leave journals in locked months alone and say so on Settings → Stripe.
Undoing a labeled bank line in a locked month is now refused. Before, Bigcapital marked the line as not labeled but
kept its bank transaction in the books.

Tests: `lib/period.spec.ts` and `packages/server/test/pulse-close.e2e-spec.ts` (14 cases in a month before the test
company's other data: each check failing and passing, the lock, nothing added or undone in a locked month, opening
again). `pulse-rev-rec.e2e-spec.ts` checks that revenue journals in locked months are left alone.

## B7. Pulse, the analyst (about 1 week)

- Ask questions in plain English about the books and the SaaS metrics. Answers come from read-only tools. Every number comes from a query, never from the model's memory.
- A monthly "what changed" note: why profit, burn or MRR moved, with the top three reasons.

Status: built. Server in `packages/server/src/modules/PulseAnalyst`.

Questions go to the AI assistant (the AI page). It now has six more read-only tools:

- SaaS metrics: MRR, ARR, churn, retention, ARPU, LTV, cash, burn and runway, with the period before.
- Customers by MRR, and finding a customer by name, email or Stripe id.
- What changed in a month: profit, net burn and MRR against the month before, the accounts and customers that moved
  them most, and the top three reasons. Left out for people who can't read the profit and loss report.
- Deferred revenue by month and by customer.
- The month-end close checklist for a month.
- A calculator, for differences, percent changes and other math on numbers from the tools.

The assistant is told that every number must come from a tool, and to use the calculator for any number a tool did not
return. Then every number in the answer is checked against the tool results in the conversation and the numbers the
person typed. Under each answer a line says "N numbers checked against your books", or lists the numbers that were
not found. The check is saved with the answer.

The "what changed" note is at SaaS → What changed, and the latest one is on the homepage. The numbers and the top three
reasons are worked out by queries. Claude writes them up in plain words (under 170 words). Every number in its note is
checked against the facts. If one is not found, Claude is asked once more with the numbers that failed. If it fails
again, or Claude can't be reached, or AI is off, the note is written from the facts alone. The page says which. A job
writes the note for the month that just ended on the 2nd of each month, for every company. "Write again" writes it now.

- Profit: income and other income minus costs, on the company's accounting basis.
- Net burn: cash out minus cash in for the month, from the bank and cash accounts. Moves between them cancel out.
- MRR: at the end of the month, from B3, with its movements. Left out when Stripe isn't connected.

Tests: `lib/lib.spec.ts` (the number finder and check, what changed, the calculator) and
`packages/server/test/pulse-analyst.e2e-spec.ts` (12 cases in two months before the test company's other data: the
facts, Claude's note kept, asked again, replaced by the plain note, the notes API, every tool, and the number check on
an assistant answer with a stand-in model).

Not checked yet: how often real Claude answers pass the number check. That needs `ANTHROPIC_API_KEY` on the server.

## B8. MCP server

An MCP server so AI assistants (Claude Code, Claude Desktop, Cursor and others) can read the books.

Status: built. Server in `packages/server/src/modules/PulseMcp`, at `/api/mcp`. It uses Streamable HTTP without
sessions: each request is a POST and gets a JSON answer.

- Sign in with an API key (Preferences → API keys), sent as `Authorization: Bearer bc_…`. The assistant sees what the
  key's owner can see: the same report permissions as the AI assistant. A role that can't read any report is turned
  away. A revoked key stops working at once.
- The tools are the AI assistant's tools and the analyst's tools from B7, about 15 in all. Every tool only reads, and
  each one says so to the assistant (`readOnlyHint`).
- The server tells the assistant to take every number from a tool and to use the calculator for any other number.
- Arguments are checked against each tool's schema before it runs. Results are JSON, cut at 100,000 characters.
- Each tool call is logged with the company, the person and the tool.

The API keys page has a card with the server address, a Claude Code command and JSON settings for other apps.

Tests: `packages/server/test/pulse-mcp.e2e-spec.ts` (9 cases with the official MCP client over HTTP: the tool list,
calls, wrong arguments, no key, a revoked key, and GET and DELETE refused).

## Later

- Recover failed payments and a cancel flow (from the old PulseARR plan).
- A dashboard for bookkeepers across all their client companies.
- More billing sources: Paddle, Lemon Squeezy, the App Store.
- Payroll imports from Gusto.
