// Stripe and rate work that runs on a clock, called from the worker's tick each minute:
//   stripe.poll_events  each importing or live source not synced in 5 minutes (due_stripe_polls)
//   stripe.check        each live source once a day, from 03:00 UTC (key `${source_id}:${day}`)
//   fx.load             once a day, from 16:30 UTC, after the ECB publishes (key `${day}`)
//   visits.prune        once a day, from 04:00 UTC, after the backup (key `${day}`)
//   plan.email          limits passed, trials ending soon and free events running out, once each (due_plan_emails)
//   weekly.email        each workspace with live Stripe data, on Monday from 12:00 UTC, about the week before (key: that
//                       week's Monday). Still sent on Tuesday, if the worker was down
//   demo.refresh        the public demo, every 6 hours and after its story changes (key `${day}:${0 to 3}:${DEMO_VERSION}`)
// ensureRates runs on worker start: when no rate is less than 5 days old (weekends and holidays have none), fx.load
// runs now. enqueue_job_once keeps each daily job to one, however many workers tick.

import type { Db } from "./pg.ts";

export const CHECK_FROM_UTC_MIN = 3 * 60;
export const PRUNE_FROM_UTC_MIN = 4 * 60;
export const FX_FROM_UTC_MIN = 16 * 60 + 30;
export const WEEKLY_FROM_UTC_MIN = 12 * 60;

/** Raise this with every change to the demo's story (worker/demo/), so the next deploy shows it right away. */
export const DEMO_VERSION = 2;

const once = (db: Db, ws: string | null, kind: string, key: string, payload: object) =>
  db.query("select public.enqueue_job_once($1, $2, $3, $4::jsonb)", [ws, kind, key, JSON.stringify(payload)]);

export async function scheduleWork(db: Db, now = new Date()): Promise<{ polls: number; checks: number; fx: boolean }> {
  const { rows } = await db.query<{ n: number | null }>("select public.due_stripe_polls(300) as n");
  const polls = Number(rows[0]?.n ?? 0) || 0;
  await db.query("select public.due_plan_emails()");
  const day = now.toISOString().slice(0, 10);
  const minute = now.getUTCHours() * 60 + now.getUTCMinutes();
  let checks = 0;
  if (minute >= CHECK_FROM_UTC_MIN) {
    const { rows: live } = await db.query<{ id: string; workspace_id: string }>("select id, workspace_id from public.sources where status = 'live' order by id");
    for (const s of live) {
      await once(db, s.workspace_id, "stripe.check", `${s.id}:${day}`, { source_id: s.id });
      checks++;
    }
  }
  const sinceMonday = (now.getUTCDay() + 6) % 7;
  if (sinceMonday === 1 || (sinceMonday === 0 && minute >= WEEKLY_FROM_UTC_MIN)) {
    const monday = new Date(Date.parse(day) - sinceMonday * 86_400_000);
    const from = new Date(monday.getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
    // Not a team that connected Stripe after the others got theirs: its first email comes next Monday.
    const { rows: teams } = await db.query<{ workspace_id: string }>(
      "select distinct workspace_id from public.sources where status = 'live' and created_at < $1::timestamptz and public.plan_state(workspace_id) <> 'ended'",
      [new Date(monday.getTime() + WEEKLY_FROM_UTC_MIN * 60_000).toISOString()],
    );
    for (const t of teams) await once(db, t.workspace_id, "weekly.email", from, { from });
  }
  if (minute >= PRUNE_FROM_UTC_MIN) await once(db, null, "visits.prune", day, {});
  await once(db, null, "demo.refresh", `${day}:${Math.floor(minute / 360)}:${DEMO_VERSION}`, {});
  const fx = minute >= FX_FROM_UTC_MIN;
  if (fx) await once(db, null, "fx.load", day, {});
  return { polls, checks, fx };
}

export async function ensureRates(db: Db, now = new Date()): Promise<boolean> {
  const { rows } = await db.query<{ fresh: boolean }>("select exists (select 1 from public.fx_rates where base = 'eur' and day >= $1::date - 5) as fresh", [now.toISOString().slice(0, 10)]);
  if (rows[0]?.fresh) return false;
  await once(db, null, "fx.load", `start:${now.toISOString().slice(0, 10)}`, {});
  return true;
}
