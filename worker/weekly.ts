// The weekly email (029_check_and_report.sql):
//   weekly.email   { from } to everyone in the workspace who hasn't turned it off, about the 7 days from that Monday
// Each person's email carries its own idempotency key, so a job that runs again never writes to someone twice.

import { weeklyEmail, worthSending, type WeeklyReport } from "../src/lib/email.ts";
import { JobError, type Job } from "../src/lib/jobs.ts";
import { sendEach, type PlanDeps } from "./plans.ts";

export async function runWeeklyEmail(d: PlanDeps, job: Job): Promise<void> {
  const from = String(job.payload.from ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !job.workspace_id) throw new JobError(`weekly.email: bad payload ${JSON.stringify(job.payload)}`, { retry: false });
  const { rows } = await d.db.query<{ user_id: string; email: string }>(
    `select m.user_id, u.email from public.workspace_members m join auth.users u on u.id = m.user_id
      where m.workspace_id = $1 and m.weekly_email and u.email is not null and public.plan_state(m.workspace_id) <> 'ended' order by m.user_id`,
    [job.workspace_id],
  );
  if (!rows.length) return;
  const { rows: found } = await d.db.query<{ report: WeeklyReport | null }>("select public.weekly_report($1, $2::date) as report", [job.workspace_id, from]);
  const report = found[0]?.report;
  if (!report || !worthSending(report)) return;
  const to = new Date(Date.parse(from) + 6 * 86_400_000).toISOString().slice(0, 10);
  await sendEach(d, rows.map((r) => ({ email: r.email, key: `weekly:${job.workspace_id}:${from}:${r.user_id}` })), weeklyEmail({ report, from, to, appUrl: d.appUrl }));
}
