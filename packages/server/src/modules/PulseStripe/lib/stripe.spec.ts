// PulseARR: the Stripe helpers' tests, ported from the old PulseARR app (tests/stripe.test.ts). fetch is mocked:
// no real network.
import { strict as assert } from 'node:assert';
import * as stripe from './index';

process.env.PULSE_SECRETS_KEY = 'a-test-secret-key-that-is-long-enough-123';

const ORG = 'emznf1mxa3dm0d';
const USER = '42';
const FAST = { tries: 3, baseMs: 1, maxMs: 2 };

const json = (
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const fakeFetch = (
  answer: (u: URL, init: RequestInit) => Response | Promise<Response>,
) => {
  const calls: { url: URL; init: RequestInit }[] = [];
  const f = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const u = new URL(String(input instanceof Request ? input.url : input));
    calls.push({ url: u, init });
    return answer(u, init);
  }) as typeof fetch;
  return { fetch: f, calls };
};
const header = (init: RequestInit, name: string) =>
  new Headers(init.headers).get(name);
const stripeErr = (
  status: number,
  message = 'x',
  extra: Record<string, unknown> = {},
) =>
  json({ error: { type: 'invalid_request_error', message, ...extra } }, status);

test("encodeParams writes Stripe's form encoding", () => {
  assert.equal(
    stripe.encodeParams({
      limit: 100,
      expand: ['data.discounts', 'data.charge'],
      created: { gte: 10, lt: 20 },
      starting_after: undefined,
      x: null,
    }),
    'created[gte]=10&created[lt]=20&expand[]=data.discounts&expand[]=data.charge&limit=100',
  );
  assert.equal(
    stripe.encodeParams({ email: 'a+b@example.com' }),
    'email=a%2Bb%40example.com',
  );
});

test('every call pins the Stripe-Version and sends the bearer', async () => {
  const s = fakeFetch(() => json({ id: 'acct_1', object: 'account' }));
  const out = await stripe
    .stripeClient({ auth: 'rk_test_abc', fetch: s.fetch })
    .get('/v1/account');
  assert.equal(out.id, 'acct_1');
  assert.equal(header(s.calls[0]!.init, 'stripe-version'), '2024-06-20');
  assert.equal(header(s.calls[0]!.init, 'authorization'), 'Bearer rk_test_abc');
  assert.equal(
    stripe.STRIPE_VERSION,
    '2024-06-20',
    'the version the fixtures use',
  );
});

test('a 429 waits and tries again, honoring Retry-After; 5xx too; a 400 is thrown at once', async () => {
  let n = 0;
  const s = fakeFetch(() =>
    ++n === 1
      ? stripeErr(429, 'Too many requests', { type: 'rate_limit_error' })
      : n === 2
        ? json({}, 503, { 'Retry-After': '0' })
        : json({ object: 'list', data: [], has_more: false }),
  );
  const started = Date.now();
  await stripe
    .stripeClient({
      auth: 'k',
      fetch: s.fetch,
      retry: { tries: 4, baseMs: 20, maxMs: 40 },
    })
    .get('/v1/customers');
  assert.equal(s.calls.length, 3);
  assert.ok(Date.now() - started >= 10, 'waited between tries');

  const bad = fakeFetch(() =>
    stripeErr(400, 'Invalid expand', { param: 'expand' }),
  );
  await assert.rejects(
    stripe
      .stripeClient({ auth: 'k', fetch: bad.fetch, retry: FAST })
      .get('/v1/customers'),
    (e: unknown) =>
      e instanceof stripe.StripeError &&
      e.status === 400 &&
      e.param === 'expand',
  );
  assert.equal(bad.calls.length, 1, 'a mistake is not repeated');

  const busy = fakeFetch(() =>
    stripeErr(429, 'Too many requests', { type: 'rate_limit_error' }),
  );
  const err = await stripe
    .stripeClient({ auth: 'k', fetch: busy.fetch, retry: FAST })
    .get('/v1/customers')
    .catch((e) => e);
  assert.ok(stripe.isRateLimited(err));
  assert.equal(busy.calls.length, 3);
});

test('a 401 refreshes once and tries again with the new token', async () => {
  const s = fakeFetch((_u, init) =>
    header(init, 'authorization') === 'Bearer at_new'
      ? json({ id: 'cus_1' })
      : stripeErr(401, 'Expired'),
  );
  const used: string[] = [];
  const client = stripe.stripeClient({
    fetch: s.fetch,
    retry: FAST,
    auth: {
      token: async () => 'at_old',
      refresh: async (u) => {
        used.push(u);
        return 'at_new';
      },
    },
  });
  assert.equal((await client.get('/v1/customers/cus_1')).id, 'cus_1');
  assert.deepEqual(used, ['at_old']);
});

test('listAll pages with starting_after', async () => {
  const all = Array.from({ length: 5 }, (_, i) => ({ id: `si_${i}` }));
  const s = fakeFetch((u) => {
    const after = u.searchParams.get('starting_after');
    const start = after ? all.findIndex((x) => x.id === after) + 1 : 0;
    return json({
      object: 'list',
      data: all.slice(start, start + 2),
      has_more: start + 2 < all.length,
    });
  });
  const got = await stripe
    .stripeClient({ auth: 'k', fetch: s.fetch })
    .listAll('/v1/subscription_items', { subscription: 'sub_1', limit: 2 });
  assert.deepEqual(
    got.map((x) => x.id),
    all.map((x) => x.id),
  );
  assert.deepEqual(
    s.calls.map((c) => c.url.searchParams.get('starting_after')),
    [null, 'si_1', 'si_3'],
  );
});

// ---------- webhook signature ----------

const BODY = JSON.stringify({ id: 'evt_1', object: 'event' });
const NOW = 1_770_000_000_000;

test('a good signature passes; a changed body, another secret, an old timestamp or no header is refused', () => {
  const t = NOW / 1000;
  const h = stripe.signatureHeader(BODY, 'whsec_a', t);
  assert.deepEqual(stripe.verifySignature(BODY, h, 'whsec_a', { now: NOW }), {
    t,
  });
  // Several v1 values (during a secret roll): one that matches is enough.
  assert.ok(
    stripe.verifySignature(
      BODY,
      `t=${t},v1=${'0'.repeat(64)},${h.split(',')[1]}`,
      'whsec_a',
      { now: NOW },
    ),
  );
  const refused = (
    body: string,
    header: string | null,
    secret = 'whsec_a',
    now = NOW,
  ) =>
    assert.throws(
      () => stripe.verifySignature(body, header, secret, { now }),
      stripe.SignatureError,
    );
  refused(BODY.replace('evt_1', 'evt_2'), h);
  refused(BODY, h, 'whsec_b');
  refused(BODY, h, 'whsec_a', NOW + 301_000);
  refused(BODY, stripe.signatureHeader(BODY, 'whsec_a', t - 400));
  refused(BODY, null);
  refused(BODY, `t=${t}`);
  refused(BODY, `t=${t},v1=zz`);
  refused(
    BODY,
    h.replace(/v1=(.)/, (_m, c) => `v1=${c === 'a' ? 'b' : 'a'}`),
  );
  refused(BODY, h, '');
});

// ---------- state ----------

test('the connect state opens only unchanged, in time, and in the browser that asked', () => {
  const nonce = stripe.newNonce();
  const state = stripe.sealState({
    organizationId: ORG,
    userId: USER,
    nonce,
    now: NOW,
  });
  assert.match(state, /^[A-Za-z0-9_-]+$/, 'URL safe');
  assert.deepEqual(stripe.openState(state, nonce, { now: NOW + 60_000 }), {
    organizationId: ORG,
    userId: USER,
    nonce,
    expiresAt: NOW + 600_000,
  });
  // Any change to the sealed value: refused.
  for (const i of [0, 10, Math.floor(state.length / 2), state.length - 2]) {
    const flipped =
      state.slice(0, i) + (state[i] === 'A' ? 'B' : 'A') + state.slice(i + 1);
    assert.throws(
      () => stripe.openState(flipped, nonce, { now: NOW }),
      stripe.StateError,
      `changed at ${i}`,
    );
  }
  // Made with another key (someone forging one): refused.
  assert.throws(
    () =>
      stripe.openState(
        stripe.sealState(
          { organizationId: ORG, userId: USER, nonce, now: NOW },
          'another-secret-key-that-is-long-enough-0000',
        ),
        nonce,
        { now: NOW },
      ),
    stripe.StateError,
  );
  assert.throws(
    () => stripe.openState(state, nonce, { now: NOW + 600_001 }),
    /ran out/,
  );
  assert.throws(
    () => stripe.openState(state, stripe.newNonce(), { now: NOW }),
    /another browser/,
  );
  assert.throws(
    () => stripe.openState(state, null, { now: NOW }),
    /another browser/,
  );
  assert.throws(() => stripe.openState('', nonce), stripe.StateError);
  assert.equal(
    stripe.cookieValue(
      `a=1; ${stripe.STATE_COOKIE}=${nonce}; b=2`,
      stripe.STATE_COOKIE,
    ),
    nonce,
  );
});

// ---------- restricted keys ----------

function stripeAccount(probe: (path: string) => Response) {
  return fakeFetch((u, init) => {
    if (u.pathname === '/v1/account' && (init.method ?? 'GET') === 'GET')
      return json({
        id: 'acct_key1',
        object: 'account',
        default_currency: 'EUR',
        business_profile: { name: 'Key Co' },
      });
    return probe(u.pathname);
  });
}

test("a read-only restricted key is accepted, after probes that can't create anything", async () => {
  const s = stripeAccount(() =>
    stripeErr(
      403,
      'The provided key does not have the required permissions for this endpoint',
    ),
  );
  const out = await stripe.checkRestrictedKey('rk_test_readonly123456', {
    fetch: s.fetch,
    retry: FAST,
  });
  assert.deepEqual(out, {
    accountId: 'acct_key1',
    accountName: 'Key Co',
    livemode: false,
    currency: 'eur',
  });
  const posts = s.calls.filter((c) => c.init.method === 'POST');
  assert.deepEqual(
    posts.map((c) => c.url.pathname).sort(),
    stripe.WRITE_PROBES.map((p) => p.path).sort(),
  );
  assert.ok(
    posts.every((c) => c.init.body === ''),
    'every probe leaves out the fields a create needs',
  );
});

test('a restricted key that can write is refused', async () => {
  // Write access to products: Stripe gets past the permission check and only refuses the missing name.
  const s = stripeAccount((path) =>
    path === '/v1/products'
      ? stripeErr(400, 'Missing required param: name.', {
          code: 'parameter_missing',
          param: 'name',
        })
      : stripeErr(403, 'no permission'),
  );
  await assert.rejects(
    stripe.checkRestrictedKey('rk_live_canwrite12345', {
      fetch: s.fetch,
      retry: FAST,
    }),
    (e: unknown) =>
      e instanceof stripe.KeyCheckError && e.problem === 'can_write',
  );
  const s2 = stripeAccount((path) =>
    path === '/v1/invoices'
      ? stripeErr(400, 'Must provide customer or from_invoice.', {
          code: 'parameter_missing',
        })
      : stripeErr(403, 'no permission'),
  );
  await assert.rejects(
    stripe.checkRestrictedKey('rk_live_canwrite12345', {
      fetch: s2.fetch,
      retry: FAST,
    }),
    /can make changes/,
  );
});

test('the probes never include endpoints where Stripe reads the body before the permission', () => {
  // A read-only key gets a 400 from these two, so probing them refused every key.
  const paths = stripe.WRITE_PROBES.map((p) => p.path);
  assert.ok(!paths.includes('/v1/webhook_endpoints'));
  assert.ok(!paths.includes('/v1/refunds'));
  assert.deepEqual(paths.sort(), [
    '/v1/coupons',
    '/v1/invoices',
    '/v1/prices',
    '/v1/products',
    '/v1/subscriptions',
  ]);
});

test("other keys: wrong kind, refused by Stripe, can't read the account, or a probe we can't read", async () => {
  await assert.rejects(
    stripe.checkRestrictedKey('sk_live_secret1234567890'),
    (e: unknown) => e instanceof stripe.KeyCheckError && e.problem === 'format',
  );
  const invalid = fakeFetch(() => stripeErr(401, 'Invalid API Key'));
  await assert.rejects(
    stripe.checkRestrictedKey('rk_test_invalid123456', {
      fetch: invalid.fetch,
      retry: FAST,
    }),
    (e: unknown) =>
      e instanceof stripe.KeyCheckError && e.problem === 'invalid',
  );
  const noAccount = fakeFetch(() => stripeErr(403, 'no permission'));
  await assert.rejects(
    stripe.checkRestrictedKey('rk_test_noaccount1234', {
      fetch: noAccount.fetch,
      retry: FAST,
    }),
    (e: unknown) =>
      e instanceof stripe.KeyCheckError && e.problem === 'account',
  );
  const odd = stripeAccount(() => stripeErr(404, 'Unrecognized request URL'));
  await assert.rejects(
    stripe.checkRestrictedKey('rk_test_oddprobe12345', {
      fetch: odd.fetch,
      retry: FAST,
    }),
    (e: unknown) =>
      e instanceof stripe.KeyCheckError && e.problem === 'unchecked',
  );
});

// ---------- events ----------

test('parseEvent keeps the changed keys and picks the object to fetch fresh', () => {
  const e = stripe.parseEvent({
    id: 'evt_1',
    object: 'event',
    type: 'customer.subscription.updated',
    created: 1770000000,
    account: 'acct_1',
    livemode: true,
    data: {
      object: { id: 'sub_1', object: 'subscription', customer: 'cus_1' },
      previous_attributes: { status: 'trialing', items: {} },
    },
  })!;
  assert.deepEqual(e, {
    id: 'evt_1',
    type: 'customer.subscription.updated',
    created: '2026-02-02T02:40:00.000Z',
    object_id: 'sub_1',
    customer_id: 'cus_1',
    changed: ['items', 'status'],
    sync_type: 'subscription',
    sync_id: 'sub_1',
    account: 'acct_1',
    livemode: true,
  });
  const of = (object: Record<string, unknown>) => {
    const p = stripe.parseEvent({
      id: 'evt_2',
      object: 'event',
      type: 'x',
      created: 1,
      data: { object },
    })!;
    return [p.sync_type, p.sync_id, p.customer_id];
  };
  assert.deepEqual(of({ id: 'cus_9', object: 'customer' }), [
    'customer',
    'cus_9',
    'cus_9',
  ]);
  assert.deepEqual(of({ id: 'plan_1', object: 'plan' }), [
    'price',
    'plan_1',
    null,
  ]);
  assert.deepEqual(
    of({
      id: 'di_1',
      object: 'discount',
      subscription: 'sub_2',
      customer: 'cus_2',
    }),
    ['subscription', 'sub_2', 'cus_2'],
  );
  assert.deepEqual(of({ id: 'di_2', object: 'discount', customer: 'cus_3' }), [
    'customer',
    'cus_3',
    'cus_3',
  ]);
  assert.deepEqual(
    of({
      id: 'ii_1',
      object: 'invoiceitem',
      invoice: 'in_1',
      customer: 'cus_4',
    }),
    ['invoice', 'in_1', 'cus_4'],
  );
  assert.deepEqual(
    of({ id: 'cn_1', object: 'credit_note', customer: 'cus_5' }),
    [null, null, 'cus_5'],
  );
  assert.equal(
    stripe.parseEvent({ id: 'nope', object: 'event', type: 'x', created: 1 }),
    null,
  );
  assert.equal(stripe.parseEvent({ id: 'evt_3', object: 'charge' }), null);
});

test("rows: a refund keeps its charge as an id and takes the charge's customer; invoice lines from both API shapes", () => {
  const r = stripe.refundRow({
    id: 're_1',
    object: 'refund',
    amount: 500,
    currency: 'USD',
    created: 1770000000,
    charge: { id: 'ch_1', object: 'charge', customer: 'cus_1' },
  });
  assert.equal(r.customer_id, 'cus_1');
  assert.equal(r.charge_id, 'ch_1');
  assert.equal((r.raw as { charge: unknown }).charge, 'ch_1');
  assert.equal(r.currency, 'usd');
  const head = { id: 'in_1', customerId: 'cus_1', subscriptionId: 'sub_1' };
  const old = stripe.invoiceLineRow(
    {
      id: 'il_1',
      type: 'subscription',
      subscription: 'sub_1',
      subscription_item: 'si_1',
      price: { id: 'price_1' },
      proration: false,
      quantity: 2,
      amount: 6000,
      discount_amounts: [{ amount: 100 }, { amount: 50 }],
      period: { start: 1, end: 2 },
    },
    head,
  );
  const now = stripe.invoiceLineRow(
    {
      id: 'il_2',
      parent: {
        type: 'subscription_item_details',
        subscription_item_details: {
          subscription: 'sub_1',
          subscription_item: 'si_1',
          proration: true,
        },
      },
      pricing: { price_details: { price: 'price_1' } },
      amount: 10,
    },
    head,
  );
  assert.deepEqual(
    [
      old.type,
      old.subscription_item_id,
      old.price_id,
      old.discount_amount,
      old.proration,
    ],
    ['subscription', 'si_1', 'price_1', 150, false],
  );
  assert.deepEqual(
    [now.type, now.subscription_item_id, now.price_id, now.proration],
    ['subscription', 'si_1', 'price_1', true],
  );
  assert.deepEqual(
    stripe.dedupe([{ id: 'a', n: 1 }, { id: 'b' }, { id: 'a', n: 2 }]),
    [{ id: 'a', n: 2 }, { id: 'b' }],
  );
  // MySQL upsert: a row only replaces one fetched at the same time or earlier, and updated_at is set last.
  const sql = stripe.upsertSql('invoice_lines', 2);
  assert.match(
    sql,
    /^INSERT INTO `pulse_stripe_invoice_lines` \(`source_id`, `invoice_id`, `id`, /,
  );
  assert.equal((sql.match(/\(\?(, \?)+\)/g) ?? []).length, 2);
  assert.match(
    sql,
    /`amount` = IF\(`updated_at` <= VALUES\(`updated_at`\), VALUES\(`amount`\), `amount`\)/,
  );
  assert.match(
    sql,
    /`updated_at` = IF\([^)]*\), VALUES\(`updated_at`\), `updated_at`\)$/,
  );
  assert.ok(!/`invoice_id` = /.test(sql), 'key columns are never updated');
  const vals = stripe.toDbValues(
    'invoice_lines',
    7,
    old,
    '2026-01-02T03:04:05.678Z',
  );
  assert.equal(vals[0], 7);
  assert.equal(vals.at(-1), '2026-01-02 03:04:05.678');
  assert.equal(typeof vals.at(-2), 'string', 'raw is JSON text');
});

test('sealed secrets open with the same key only', () => {
  const { seal, unseal } = require('./seal');
  const s = seal('rk_test_abc');
  assert.match(s, /^v1:/);
  assert.equal(unseal(s), 'rk_test_abc');
  assert.throws(() => unseal(s, 'another-secret-key-that-is-long-enough-0000'));
});
