# The public demo

Written December 22, 2026. `app.pulsearr.com/demo` shows the real app on a made-up company, Acme, to anyone. Nobody signs up, and nothing can be changed. A bar on every page says "Sample data".

This is the one exception to "no sample data" (`CLAUDE.md`). A new workspace still starts empty, and the demo's workspace never shows up for a real person.

## How it works

1. **The story** (`worker/demo/story.ts`) works out every visit and every Stripe object from the time it's asked for, and nothing else. The same moment gives the same story, down to the ids. Visitors are fixed to their calendar day, and customers to how long ago they paid, so the last 30 days always read the same.
2. **The job** (`demo.refresh`, `worker/demo/refresh.ts`) writes it every 6 hours, and again after a deploy that raises `DEMO_VERSION` in `worker/schedule.ts`. One transaction swaps the old rows for the new ones, which takes about 15 seconds. MRR, the feed and the matching to visitors come from the same engine a real team's do. Two runs at once, or one that stops halfway, end with the same rows.
3. **The one way in** (`demo_read`, `supabase/migrations/014_demo.sql`, last replaced in `019_demo_customers.sql`) has Acme's workspace written into it. It knows a short list of reads by name and changes nothing. Only the server may call it.
4. **The API** (`/api/demo/rest/v1`, `src/lib/demoReads.ts`) checks each question against `DEMO_READS` in `src/lib/demo.ts` before asking the database. It keeps answers for 5 minutes, and limits new questions to 300 every 5 minutes for each visitor and 3,000 for everyone.
5. **The screens** are the app's own. `DemoShell` gives them a client that talks to that API and a member's role, so buttons that change things stay hidden. Links go through `src/components/AppLink.tsx`, which adds `/demo`.

Acme's Stripe account is stored as disconnected with no tokens, so no Stripe job ever picks it up. The demo shows it as connected.

Every person is invented, and every email ends in `.example`, which can't belong to anyone. The sources are real sites (Google, ChatGPT, X), because that's what a team would see. Acme's numbers say nothing about them.

## The story it tells

About 12,600 visitors and $4,700 of new MRR in the last 30 days.

- ChatGPT brings 5% of the visitors and 27% of the new MRR. X brings 17% and 6%.
- `/compare/acme-vs-spreadsheets` gets a seventh of the homepage's visitors and earns more.
- A Product Hunt launch 12 days ago made the biggest day.
- The newest customer to open from the feed (`cus_Acme0000`) came from a ChatGPT answer, looked at pricing, signed up on a second visit and paid $99 a month on a third.

`tests/db/demo.test.ts` checks these, and that Overview, Channels and Revenue agree.

## Adding a screen or a read

1. Add the read to `DEMO_READS` and to the `case` in a new migration that replaces `demo_read`. `tests/demo.test.ts` fails when the two differ, so point it at the new file.
2. Add its page under `src/app/demo/`, and link to it through `AppLink`.
3. If it needs new data, add that to the story and raise `DEMO_VERSION`.

## Cost

About 150 MB on the server's disk and 7.4 MB in each nightly dump: under $0.01 a month at Beta and at Growth.
