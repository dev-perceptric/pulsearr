// The worker's part of plans and companies (docs/plans.md):
//   plan.email         { about: events | companies | trial | free-soon | free-used, limit?, ends_at? } to the workspace's owners and admins
//   company.profiles   names, industries and sizes of companies seen for the first time, 25 a call. One waits at a time
//   company.alert      { company_id, since } to everyone watching a company that came back, 10 minutes after it did
// Each person's email carries its own idempotency key, so a job that runs again never writes to someone twice.

import { companyEmail, EmailError, PLAN_ABOUTS, planEmail, type Email, type PlanAbout, type SendResult } from "../src/lib/email.ts";
import { JobError, type Job } from "../src/lib/jobs.ts";
import { MoltsetsBusy, MoltsetsError, PROFILES_AT_ONCE, profilesOf } from "../src/lib/moltsets.ts";
import { SIZES } from "../src/lib/plans.ts";
import type { RetryOptions } from "../src/lib/retry.ts";
import type { Db } from "./pg.ts";

export type PlanDeps = {
  db: Db;
  send: (email: Email) => Promise<SendResult>;
  appUrl: string;
  log: (msg: string) => void;
  fetch?: typeof fetch;
  /** MOLTSETS_API_KEY, or "" while companies are off. */
  moltsetsKey?: () => string;
  retry?: RetryOptions;
};

/** Send to each; one refused address never stops the others. A busy sender is thrown, so the job runs again. */
export async function sendEach(d: PlanDeps, to: { email: string; key: string }[], mail: Omit<Email, "to" | "idempotencyKey">) {
  let busy: unknown = null;
  for (const t of to) {
    try {
      await d.send({ to: t.email, ...mail, idempotencyKey: t.key });
    } catch (e) {
      if (e instanceof EmailError && !e.retry) d.log(`email refused (${e.status}) for ${t.key}`);
      else busy = e;
    }
  }
  if (busy) throw busy;
}

export async function runPlanEmail(d: PlanDeps, job: Job): Promise<void> {
  const about = job.payload.about as PlanAbout;
  if (!PLAN_ABOUTS.includes(about) || !job.workspace_id) throw new JobError(`plan.email: bad payload ${JSON.stringify(job.payload)}`, { retry: false });
  const { rows } = await d.db.query<{ name: string; state: string; user_id: string; email: string }>(
    `select w.name, public.plan_state(w.id) as state, m.user_id, u.email
       from public.workspaces w join public.workspace_members m on m.workspace_id = w.id and m.role in ('owner', 'admin') join auth.users u on u.id = m.user_id
      where w.id = $1 and u.email is not null order by m.user_id`,
    [job.workspace_id],
  );
  // Gone, or they picked a plan while this waited.
  const still: Partial<Record<PlanAbout, string>> = { trial: "trial", "free-soon": "free", "free-used": "ended" };
  if (!rows.length || (still[about] && rows[0]!.state !== still[about])) return;
  const limit = Number(job.payload.limit) || 0;
  const mail = planEmail({ about, workspaceName: rows[0]!.name, limit, biggest: limit >= SIZES.at(-1)!.events, endsAt: String(job.payload.ends_at ?? ""), appUrl: d.appUrl });
  await sendEach(d, rows.map((r) => ({ email: r.email, key: `plan:${job.workspace_id}:${job.key}:${r.user_id}` })), mail);
}

export async function runCompanyAlert(d: PlanDeps, job: Job): Promise<void> {
  const id = String(job.payload.company_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new JobError(`company.alert: bad company_id ${JSON.stringify(id)}`, { retry: false });
  const { rows } = await d.db.query<{ company: string; workspace: string; user_id: string; email: string }>(
    `select coalesce(p.name, c.domain) as company, w.name as workspace, u.id as user_id, u.email
       from public.site_companies c join public.workspaces w on w.id = c.workspace_id and w.companies_on and public.plan_names(w.id)
       join public.company_watchers a on a.company_id = c.id
       join public.workspace_members m on m.workspace_id = c.workspace_id and m.user_id = a.user_id
       join auth.users u on u.id = a.user_id left join public.company_profiles p on p.domain = c.domain
      where c.id = $1 and u.email is not null order by u.id`,
    [id],
  );
  if (!rows.length) return;
  const { rows: pages } = await d.db.query<{ path: string; views: number }>(
    `select e.path, count(*)::int as views from public.site_visitors v join public.site_events e on e.visitor_id = v.id
      where v.company_id = $1 and e.kind = 'pageview' and e.at >= $2::timestamptz group by e.path order by 2 desc, min(e.at) limit 10`,
    [id, String(job.payload.since)],
  );
  if (!pages.length) return;
  const mail = companyEmail({ company: rows[0]!.company, id, pages, workspaceName: rows[0]!.workspace, appUrl: d.appUrl });
  await sendEach(d, rows.map((r) => ({ email: r.email, key: `company:${job.key}:${r.user_id}` })), mail);
}

/** Fill in the companies still waiting for a name. Returns how many were asked about. */
export async function runCompanyProfiles(d: PlanDeps, signal: AbortSignal): Promise<number> {
  const key = d.moltsetsKey?.() ?? "";
  if (!key) return 0;
  let done = 0;
  while (!signal.aborted) {
    const { rows } = await d.db.query<{ domain: string }>("select domain from public.companies_to_profile($1) as domain", [PROFILES_AT_ONCE]);
    if (!rows.length) return done;
    const domains = rows.map((r) => r.domain);
    let found;
    try {
      found = await profilesOf(domains, { key, fetch: d.fetch, signal, retry: d.retry });
    } catch (e) {
      // Their limits clear over hours: the job waits as long as they say, and that isn't a failed try.
      if (e instanceof MoltsetsBusy) throw new JobError(e.message, { waitS: e.waitS });
      if (e instanceof MoltsetsError && e.status < 500) throw new JobError(e.message, { waitS: 3600 });
      throw e;
    }
    const by = new Map(found.map((p) => [p.domain, p]));
    await d.db.query("select public.save_profiles($1::jsonb)", [JSON.stringify(domains.map((domain) => by.get(domain) ?? { domain }))]);
    done += domains.length;
  }
  return done;
}
