import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { handleSigninHook, signedByGoTrue, type HookDeps } from "../src/lib/signinEmail.ts";

const NOW = 1_800_000_000;
const KEY = Buffer.from("a test secret of some length").toString("base64");
const secret = `v1,whsec_${KEY}`;

function signed(body: string, o: { t?: number; key?: string } = {}) {
  const t = String(o.t ?? NOW);
  const sig = createHmac("sha256", Buffer.from(o.key ?? KEY, "base64")).update(`msg_1.${t}.${body}`).digest("base64");
  return new Headers({ "webhook-id": "msg_1", "webhook-timestamp": t, "webhook-signature": `v1,${sig}` });
}
function setup(status = 202) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), body: JSON.parse(String(init.body)) });
    return Response.json(status < 400 ? { id: "tx_1" } : { error: { message: "busy" } }, { status });
  }) as unknown as typeof fetch;
  const deps: HookDeps = {
    secret,
    supabaseUrl: "https://db.pulsearr.com",
    appUrl: "https://app.pulsearr.com",
    template: (n) => readFile(`public/email-templates/${n}.html`, "utf8"),
    send: { fetch: fetcher, claritiaKey: "ck_1" },
    now: NOW,
  };
  return { calls, deps };
}
const call = (user: object, email_data: object) => JSON.stringify({ user, email_data });
const quietly = async <T>(f: () => Promise<T>) => {
  const error = console.error;
  console.error = () => {};
  try {
    return await f();
  } finally {
    console.error = error;
  }
};

test("a sign-in code goes through Claritia with the code, the link and nothing left to fill", async () => {
  const { calls, deps } = setup();
  const body = call({ email: "ada@example.com" }, { email_action_type: "magiclink", token: "123456", token_hash: "h/1", redirect_to: "https://app.pulsearr.com/overview?a=1&b=2" });
  assert.equal((await handleSigninHook(signed(body), body, deps)).status, 200);
  assert.equal(calls.length, 1);
  const sent = calls[0]!.body as Record<string, string>;
  assert.equal(calls[0]!.url, "https://app.tryclaritia.com/api/v1/emails/send");
  assert.equal(sent.to, "ada@example.com");
  assert.equal(sent.email, "signin");
  assert.equal(sent.retry_unclear, true);
  assert.equal(sent.idempotency_key, "signin:msg_1:0");
  assert.equal(sent.subject, "Your PulseARR sign-in code");
  const link = "https://db.pulsearr.com/auth/v1/verify?token=h%2F1&type=magiclink&redirect_to=https%3A%2F%2Fapp.pulsearr.com%2Foverview%3Fa%3D1%26b%3D2";
  assert.ok(sent.text!.includes("123456") && sent.text!.includes(link));
  assert.ok(sent.html!.includes("123456") && sent.html!.includes(link.replaceAll("&", "&amp;")));
  assert.ok(!sent.html!.includes("{{"));
});

test("every kind the app uses has its own email, and what a person typed is safe in it", async () => {
  for (const [type, subject] of [["signup", "Your PulseARR sign-in code"], ["invite", "You're invited to PulseARR"]] as const) {
    const { calls, deps } = setup();
    const body = call({ email: `"<b>x</b>"@example.com` }, { email_action_type: type, token: "123456", token_hash: "h" });
    assert.equal((await handleSigninHook(signed(body), body, deps)).status, 200);
    assert.equal(calls[0]!.body.subject, subject);
    assert.ok(!String(calls[0]!.body.html).includes("<b>x</b>") && !String(calls[0]!.body.html).includes("{{"));
  }
});

test("an email change asks both addresses, each with its own link", async () => {
  const { calls, deps } = setup();
  const body = call({ email: "old@example.com", new_email: "new@example.com" }, { email_action_type: "email_change", token: "1", token_hash: "for-new", token_new: "2", token_hash_new: "for-old" });
  assert.equal((await handleSigninHook(signed(body), body, deps)).status, 200);
  assert.deepEqual(calls.map((c) => [c.body.to, /token=([\w-]+)/.exec(String(c.body.text))![1], c.body.idempotency_key]), [["old@example.com", "for-old", "signin:msg_1:0"], ["new@example.com", "for-new", "signin:msg_1:1"]]);
});

test("only GoTrue can ask: a wrong, old or missing signature sends nothing", async () => {
  const { calls, deps } = setup();
  const body = call({ email: "ada@example.com" }, { email_action_type: "magiclink", token: "1", token_hash: "h" });
  const wrong = Buffer.from("another secret").toString("base64");
  for (const h of [new Headers(), signed(body, { key: wrong }), signed(body, { t: NOW - 301 }), signed(`${body} `)]) assert.equal((await handleSigninHook(h, body, deps)).status, 401);
  assert.equal((await handleSigninHook(signed(body), body, { ...deps, secret: "" })).status, 401);
  assert.equal(calls.length, 0);
  assert.ok(signedByGoTrue(signed(body), body, secret, NOW));
});

test("when the email can't be sent GoTrue hears so, after one try", async () => {
  const { calls, deps } = setup(503);
  const body = call({ email: "ada@example.com" }, { email_action_type: "magiclink", token: "1", token_hash: "h" });
  const answer = await quietly(() => handleSigninHook(signed(body), body, deps));
  assert.equal(answer.status, 500);
  assert.equal(calls.length, 1);
});

test("a signed call that isn't about an email is refused, and an unknown kind sends nothing", async () => {
  const { calls, deps } = setup();
  for (const body of ["nope", "null", "{}"]) assert.equal((await handleSigninHook(signed(body), body, deps)).status, 400);
  const body = call({ email: "ada@example.com" }, { email_action_type: "password_changed_notification" });
  assert.equal((await quietly(() => handleSigninHook(signed(body), body, deps))).status, 200);
  assert.equal(calls.length, 0);
});
