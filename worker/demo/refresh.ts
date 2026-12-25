// demo.refresh: write Acme's story (story.ts) into the database, in one transaction. Visitors of the demo see the old
// rows until it's done and the new ones after, never half of each, and a run that stops halfway leaves the old ones.
// Every id comes from the story, so a second run ends with the same rows and links to them keep working.
//
// Money goes the way a real team's does: Stripe objects into the clean tables, then the engine, one customer at a time.
// Only rows of the demo's own workspace are ever deleted.

import { DEMO } from "../../src/lib/demo.ts";
import { chargeRow, customerRow, invoiceLineRow, invoiceRow, priceRow, productRow, refundRow, subscriptionItemRow, subscriptionRow, type Row, type TableName } from "../../src/lib/stripe/index.ts";
import { rebuildCustomer } from "../mrr.ts";
import { inTransaction, type Db } from "../pg.ts";
import { upsertRows } from "../stripe/source.ts";
import { demoStory, type Story } from "./story.ts";

type Obj = Record<string, unknown>;
const CHUNK = 5000;
const iso = (t: number) => new Date(t * 1000).toISOString();
const dataOf = (v: unknown) => (v as { data: Obj[] }).data;

/** Many rows in one insert. `cols` are the columns and their types, read from the JSON by name. */
async function insertMany(db: Db, table: string, cols: Record<string, string>, rows: object[]) {
  const names = Object.keys(cols).join(", ");
  const typed = Object.entries(cols).map(([c, t]) => `${c} ${t}`).join(", ");
  for (let i = 0; i < rows.length; i += CHUNK)
    await db.query(`insert into public.${table} (${names}) select ${names} from jsonb_to_recordset($1::jsonb) as r(${typed})`, [JSON.stringify(rows.slice(i, i + CHUNK))]);
}

/** The demo's one member: a user with no email or password, so nobody can ever sign in as them. */
async function member(db: Db) {
  await db.query("insert into auth.users (id, created_at) values ($1, now()) on conflict (id) do nothing", [DEMO.user]);
  // Supabase's sign-in service can't read a user whose token columns are null.
  const { rows } = await db.query<{ column_name: string }>(
    "select column_name from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name in ('confirmation_token', 'recovery_token', 'email_change', 'email_change_token_new')",
  );
  if (rows.length) await db.query(`update auth.users set ${rows.map((r) => `${r.column_name} = coalesce(${r.column_name}, '')`).join(", ")} where id = $1`, [DEMO.user]);
  await db.query("insert into public.workspaces (id, name, currency, new_mrr_goal) values ($1, $2, $3, 600000) on conflict (id) do update set name = excluded.name, currency = excluded.currency, new_mrr_goal = excluded.new_mrr_goal", [
    DEMO.workspace, DEMO.name, DEMO.currency,
  ]);
  await db.query("insert into public.workspace_members (workspace_id, user_id, role, email) values ($1, $2, 'member', $3) on conflict (workspace_id, user_id) do update set role = 'member'", [DEMO.workspace, DEMO.user, `demo@${DEMO.domain}`]);
}

async function website(db: Db, s: Story, now: Date) {
  const [ws, site] = [DEMO.workspace, DEMO.site];
  // The rows that point at visitors first, so deleting visitors has nothing left to follow.
  for (const t of ["site_customers", "site_visitor_days", "site_events", "site_visitors", "site_people"]) await db.query(`delete from public.${t} where workspace_id = $1`, [ws]);
  const first = s.events.reduce((a, e) => Math.min(a, e.at), Infinity);
  await db.query(
    "insert into public.sites (id, workspace_id, domain, created_at, last_event_at, has_languages) values ($1, $2, $3, $4, $5, true) on conflict (id) do update set domain = excluded.domain, created_at = excluded.created_at, last_event_at = excluded.last_event_at, limited_at = null, has_languages = true",
    [site, ws, DEMO.domain, iso(first), now.toISOString()],
  );
  const own = { site_id: site, workspace_id: ws };
  const seen = <T extends { first_seen: number; last_seen: number }>(v: T) => ({ ...v, ...own, first_seen: iso(v.first_seen), last_seen: iso(v.last_seen) });
  await insertMany(db, "site_people", { id: "uuid", site_id: "uuid", workspace_id: "uuid", user_id: "text", email: "text", name: "text", traits: "jsonb", first_seen: "timestamptz", last_seen: "timestamptz" }, s.people.map(seen));
  await insertMany(
    db,
    "site_visitors",
    {
      id: "uuid", site_id: "uuid", workspace_id: "uuid", vid: "uuid", person_id: "uuid", first_seen: "timestamptz", last_seen: "timestamptz", sessions: "int", pageviews: "int",
      first_channel: "text", first_source: "text", first_medium: "text", first_campaign: "text", first_landing: "text", last_channel: "text", last_source: "text", last_campaign: "text",
      device: "text", browser: "text", os: "text", country: "text", language: "text",
    },
    s.visitors.map(seen),
  );
  await insertMany(
    db,
    "site_events",
    { site_id: "uuid", workspace_id: "uuid", visitor_id: "uuid", eid: "uuid", sid: "uuid", at: "timestamptz", kind: "text", name: "text", path: "text", source: "text", props: "jsonb", seconds: "smallint" },
    s.events.map((e) => ({ ...e, ...own, at: iso(e.at) })),
  );
  await insertMany(db, "site_visitor_days", { visitor_id: "uuid", day: "date", site_id: "uuid", workspace_id: "uuid" }, s.days.map((d) => ({ ...d, ...own })));
}

async function stripe(db: Db, s: Story, now: Date) {
  const [ws, id] = [DEMO.workspace, DEMO.source];
  const source = { id, workspace_id: ws };
  await db.query("delete from public.sources where workspace_id = $1", [ws]); // every Stripe and MRR row goes with it
  await db.query("delete from public.mrr_daily where workspace_id = $1", [ws]);
  // 'disconnected', with no tokens: no Stripe job ever picks it up. demo_read shows it as live.
  await db.query(
    "insert into public.sources (id, workspace_id, kind, account_id, account_name, livemode, status, last_synced_at, created_at) values ($1, $2, 'stripe_app', $3, $4, true, 'disconnected', $5, $6)",
    [id, ws, DEMO.account, DEMO.name, now.toISOString(), iso(s.customers.reduce((a, c) => Math.min(a, c.created as number), Infinity))],
  );
  const lines = s.invoices.flatMap((inv) => dataOf(inv.lines).map((l) => invoiceLineRow(l, { id: inv.id as string, customerId: inv.customer as string, subscriptionId: inv.subscription as string })));
  const tables: [TableName, Row[]][] = [
    ["products", s.products.map(productRow)],
    ["prices", s.prices.map(priceRow)],
    ["customers", s.customers.map(customerRow)],
    ["subscriptions", s.subscriptions.map(subscriptionRow)],
    ["subscription_items", s.subscriptions.flatMap((x) => dataOf(x.items).map((it) => subscriptionItemRow(it, x.id as string)))],
    ["invoices", s.invoices.map(invoiceRow)],
    ["invoice_lines", lines],
    ["charges", s.charges.map(chargeRow)],
    ["refunds", s.refunds.map((r) => refundRow(r, (s.charges.find((c) => c.id === r.charge)?.customer as string | undefined) ?? null))],
  ];
  for (const [table, rows] of tables) await upsertRows(db, source, table, rows, now.toISOString());
  await insertMany(
    db,
    "stripe_events",
    { source_id: "uuid", workspace_id: "uuid", id: "text", type: "text", created: "timestamptz", object_id: "text", customer_id: "text", changed: "text[]", processed_at: "timestamptz" },
    s.stripeEvents.map((e) => ({ ...e, source_id: id, workspace_id: ws, created: iso(e.created), processed_at: iso(e.created) })),
  );
  const today = now.toISOString().slice(0, 10);
  for (const c of s.customers) await rebuildCustomer(db, { workspace_id: ws, source_id: id, customer_id: c.id }, today, { daily: false });
  await db.query("select public.rebuild_mrr_daily($1)", [ws]);
  // What the nightly check leaves behind: these numbers were just worked out from the same subscriptions.
  await db.query(
    `update public.sources s set last_check = jsonb_build_object('at', $2::text, 'skipped', 0, 'found', 0, 'still', 0, 'off', '[]'::jsonb,
       'checked', (select count(*) from public.mrr_customer_days d where d.source_id = s.id and d.to_day is null and d.mrr > 0)) where s.id = $1`,
    [id, now.toISOString()],
  );
}

/** Rebuild the demo as it should look at `now`. */
export async function refreshDemo(db: Db, now = new Date()): Promise<{ visitors: number; events: number; customers: number }> {
  const s = demoStory(now);
  await inTransaction(db, async (one) => {
    // The engine reads a customer's rows side by side, but a transaction is one connection: one question at a time.
    let last: Promise<unknown> = Promise.resolve();
    const tx = { query: (text: string, params?: unknown[]) => (last = last.catch(() => undefined).then(() => one.query(text, params))) } as Db;
    // Two runs at once: the second waits, then writes the same rows again.
    await tx.query("select pg_advisory_xact_lock(hashtextextended('demo.refresh', 0))");
    await member(tx);
    await website(tx, s, now);
    await stripe(tx, s, now);
  });
  return { visitors: s.visitors.length, events: s.events.length, customers: s.customers.length };
}
