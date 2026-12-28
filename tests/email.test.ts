import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { signatureHeader } from "../src/lib/stripe/index.ts";
import { EmailError, esc, inviteEmail, sendEmail, weeklyEmail, worthSending, type Email, type WeeklyReport } from "../src/lib/email.ts";

const mail: Email = { to: "ada@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi", idempotencyKey: "inv-1" };
const fast = { baseMs: 1, maxMs: 4 };

function fakeFetch(answers: (() => Response | Promise<Response>)[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    const next = answers[Math.min(calls.length - 1, answers.length - 1)]!;
    return next();
  }) as unknown as typeof fetch;
  return { f, calls };
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

test("sendEmail posts to Resend with the key and the idempotency key", async () => {
  const { f, calls } = fakeFetch([() => json({ id: "em_1" })]);
  assert.deepEqual(await sendEmail({ ...mail, replyTo: "help@pulsearr.com" }, { fetch: f, apiKey: "re_test" }), { id: "em_1" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]!.url, "https://api.resend.com/emails");
  const h = calls[0]!.init.headers as Record<string, string>;
  assert.equal(h.Authorization, "Bearer re_test");
  assert.equal(h["Idempotency-Key"], "inv-1");
  const body = JSON.parse(String(calls[0]!.init.body));
  assert.deepEqual(body.to, ["ada@example.com"]);
  assert.equal(body.reply_to, "help@pulsearr.com");
  assert.equal(body.text, "Hi");
  assert.ok(body.from);
});

test("a busy Resend is tried again with the same idempotency key", async () => {
  const { f, calls } = fakeFetch([() => json({ message: "busy" }, 503), () => { throw new TypeError("fetch failed"); }, () => json({ id: "em_2" })]);
  assert.deepEqual(await sendEmail(mail, { fetch: f, apiKey: "re_test", retry: fast }), { id: "em_2" });
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => (c.init.headers as Record<string, string>)["Idempotency-Key"] === "inv-1"));
});

test("a refused email isn't retried and says it can't be", async () => {
  const { f, calls } = fakeFetch([() => json({ name: "validation_error", message: "Invalid `to` field" }, 422)]);
  await assert.rejects(sendEmail(mail, { fetch: f, apiKey: "re_test", retry: fast }), (e: unknown) => e instanceof EmailError && e.status === 422 && !e.retry);
  assert.equal(calls.length, 1);
});

test("with a Claritia key, email goes there, one address at a time, and never to Resend", async () => {
  const { f, calls } = fakeFetch([() => json({ error: { message: "busy" } }, 503), () => json({ id: "tx_1" }, 202)]);
  const sent = await sendEmail({ ...mail, to: ["ada@example.com", "lin@example.com"], from: "Pulse at PulseARR <pulse@pulsearr.com>", replyTo: "help@pulsearr.com" }, { fetch: f, apiKey: "re_test", claritiaKey: "ck_1", retry: fast });
  assert.deepEqual(sent, { id: "tx_1" });
  assert.ok(calls.every((c) => c.url === "https://app.tryclaritia.com/api/v1/emails/send" && (c.init.headers as Record<string, string>).Authorization === "Bearer ck_1"));
  const bodies = calls.map((c) => JSON.parse(String(c.init.body)));
  assert.deepEqual(bodies.map((b) => [b.to, b.idempotency_key]), [["ada@example.com", "inv-1:ada@example.com"], ["ada@example.com", "inv-1:ada@example.com"], ["lin@example.com", "inv-1:lin@example.com"]]);
  assert.deepEqual([bodies[0].email, bodies[0].from_name, bodies[0].reply_to, bodies[0].retry_unclear], ["product", "Pulse at PulseARR", "help@pulsearr.com", undefined]);
});

test("what Claritia refuses isn't retried, and doesn't go around it through Resend", async () => {
  const { f, calls } = fakeFetch([() => json({ error: { type: "validation_error", message: "Check the to address." } }, 422)]);
  await assert.rejects(sendEmail(mail, { fetch: f, apiKey: "re_test", claritiaKey: "ck_1", retry: fast }), (e: unknown) => e instanceof EmailError && e.status === 422 && !e.retry && /Check the to address/.test(e.message));
  assert.equal(calls.length, 1);
});

test("without a key, sending is a quiet no-op outside production", async () => {
  const { f, calls } = fakeFetch([() => json({ id: "x" })]);
  const env = process.env.NODE_ENV;
  const info = console.info;
  console.info = () => {};
  try {
    process.env.NODE_ENV = "test";
    assert.deepEqual(await sendEmail(mail, { fetch: f, apiKey: "" }), { skipped: true });
    process.env.NODE_ENV = "production";
    await assert.rejects(sendEmail(mail, { fetch: f, apiKey: "" }), /RESEND_API_KEY/);
  } finally {
    process.env.NODE_ENV = env;
    console.info = info;
  }
  assert.equal(calls.length, 0);
});

test("esc makes text safe for HTML", () => {
  assert.equal(esc(`<a href="x">Tom & 'Jerry'</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
});

test("the invite email has one serif line, one button and a plain-text version", () => {
  const m = inviteEmail({ workspaceName: "Acme <Labs>", inviterEmail: "lin@acme.com", appUrl: "https://app.pulsearr.com/" });
  assert.equal(m.subject, "Join Acme <Labs> on PulseARR");
  assert.ok(m.html.includes("Join Acme &lt;Labs&gt;"));
  assert.ok(!m.html.includes("<Labs>"), "the workspace name must be escaped");
  assert.ok(m.html.includes('href="https://app.pulsearr.com/signin"'));
  assert.ok(m.html.includes("#000522"), "navy header strip");
  assert.equal((m.html.match(/<h1/g) ?? []).length, 1);
  assert.equal((m.html.match(/<a /g) ?? []).length, 1);
  assert.ok(m.text.includes("lin@acme.com invited you to the Acme <Labs> workspace."));
  assert.ok(m.text.includes("Join Acme <Labs>: https://app.pulsearr.com/signin"));
  assert.ok(!/[\u{1F300}-\u{1FAFF}☀-➿]|!|—/u.test(m.text + m.subject), "no emoji, exclamation points or em dashes");
  const anon = inviteEmail({ workspaceName: "Acme", inviterEmail: null, appUrl: "https://app.pulsearr.com" });
  assert.ok(anon.text.startsWith("Join Acme on PulseARR"));
  assert.ok(anon.text.includes("Someone on your team invited you"));
});

const WEEK: WeeklyReport = {
  name: "Acme <Labs>", currency: "usd", mrr: 4821300, mrr_before: 4697300, visitors: 1840, visitors_before: 1510,
  moves: { new: { amount: 142000, customers: 6 }, churn: { amount: -18000, customers: 7 } },
  left: [{ name: "Birch <b>Co</b>", amount: -9900 }], left_total: 7,
  sources: [{ label: "Google", known: true, customers: 4, new_mrr: 98000 }, { label: null, known: false, customers: 2, new_mrr: 44000 }],
};
const weekly = (r: Partial<WeeklyReport> = {}) => weeklyEmail({ report: { ...WEEK, ...r }, from: "2026-12-14", to: "2026-12-20", appUrl: "https://app.pulsearr.com/" });

test("the weekly email leads with the number, and says what moved, who left and where they came from", () => {
  const m = weekly();
  assert.equal(m.subject, "MRR $48,213, up $1,240 last week");
  for (const line of ["Acme <Labs>, Dec 14 to Dec 20", "New customers (6): +$1,420", "Canceled (7): −$180", "Birch <b>Co</b>: −$99.00", "6 more", "Google (4 customers): +$980", "No visit seen (2 customers): +$440", "1,840 people visited your website, compared with 1,510 the week before."]) assert.ok(m.text.includes(line), line);
  assert.ok(m.text.includes("https://app.pulsearr.com/revenue?range=custom&from=2026-12-14&to=2026-12-20"));
  assert.ok(m.html.includes('href="https://app.pulsearr.com/settings/account"'), "a way to turn it off");
  assert.ok(!m.html.includes("<Labs>") && !m.html.includes("<b>Co"), "names from Stripe are escaped");
  assert.ok(!/[\u{1F300}-\u{1FAFF}☀-➿]|!|—/u.test(m.text + m.subject));
});

test("a week that went down, stood still, or has no website", () => {
  assert.equal(weekly({ mrr: 4600000 }).subject, "MRR $46,000, down $973 last week");
  const still = weekly({ mrr: 4697300, moves: {}, left: [], left_total: 0, sources: [], visitors: null });
  assert.equal(still.subject, "MRR $46,973, no change last week");
  assert.ok(still.text.includes("Nobody joined, left or changed plan."));
  assert.ok(!/What moved it|Who left|came from|visited/.test(still.text));
  assert.ok(!weekly({ sources: [{ label: null, known: false, customers: 6, new_mrr: 142000 }] }).text.includes("came from"));
  assert.equal(weekly({ currency: "jpy", mrr: 4200, mrr_before: 4000 }).subject, "MRR ¥4,200, up ¥200 last week");
  const many = weekly({ sources: Array.from({ length: 8 }, (_, i) => ({ label: `s${i}`, known: true, customers: 1, new_mrr: 1000 })) }).text;
  assert.ok(many.includes("Everything else (3 customers): +$30") && !many.includes("s5"));
  assert.equal(worthSending({ ...WEEK, mrr: 0, mrr_before: 0, moves: {} }), false);
  assert.equal(worthSending({ ...WEEK, mrr: 0, mrr_before: 0 }), true);
});

test("Resend's address appears only in src/lib/email.ts", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|mjs|js)$/.test(n) ? [p] : [];
    });
  const hits = [...files("src"), ...files("worker")].filter((f) => readFileSync(f, "utf8").includes("api.resend.com"));
  assert.deepEqual(hits, [join("src", "lib", "email.ts")]);
});

test("Claritia's news about an email needs its signature, and only the id is logged", async () => {
  const { POST } = await import("../src/app/api/email/events/route.ts");
  const post = (body: string, sig: string) => POST(new Request("https://app.test/api/email/events", { method: "POST", body, headers: { "claritia-signature": sig } }));
  const body = JSON.stringify({ type: "email.bounced", data: { id: "tx_9", email: "signin", to: "ada@example.com" } });
  const lines: string[] = [];
  const error = console.error;
  console.error = (m: string) => void lines.push(m);
  try {
    process.env.CLARITIA_WEBHOOK_SECRET = "whsec_c";
    assert.equal((await post(body, signatureHeader(body, "whsec_c"))).status, 200);
    assert.equal((await post(body, signatureHeader(body, "another"))).status, 401);
    delete process.env.CLARITIA_WEBHOOK_SECRET;
    assert.equal((await post(body, signatureHeader(body, ""))).status, 401);
  } finally {
    console.error = error;
  }
  assert.equal(lines.length, 1);
  assert.ok(lines[0]!.includes("tx_9") && !lines[0]!.includes("ada@"));
});
