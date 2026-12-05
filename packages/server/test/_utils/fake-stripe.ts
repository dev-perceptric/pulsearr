// PulseARR: a small in-memory Stripe for the Stripe connect tests. It answers the calls the PulseStripe module
// makes: lists (with starting_after / ending_before), single objects, /v1/account, and write probes (refused, as
// for a read-only key). Tests can make the next matching call fail.
type Obj = Record<string, any>;

export type FakeFailure = {
  /** Which calls fail: matched on the path and the query. */
  when: (path: string, q: URLSearchParams) => boolean;
  /** 'network' throws like a dropped connection; a number answers with that status. */
  error: 'network' | number;
  /** How many matching calls fail. Infinity for all of them. */
  times: number;
};

const LIST_PATHS: Record<string, string> = {
  '/v1/products': 'products',
  '/v1/prices': 'prices',
  '/v1/coupons': 'coupons',
  '/v1/customers': 'customers',
  '/v1/subscriptions': 'subscriptions',
  '/v1/invoices': 'invoices',
  '/v1/charges': 'charges',
  '/v1/refunds': 'refunds',
  '/v1/disputes': 'disputes',
  '/v1/payouts': 'payouts',
  '/v1/balance_transactions': 'balance_transactions',
  '/v1/events': 'events',
  '/v1/test_helpers/test_clocks': 'test_clocks',
};

const NOW_S = Math.floor(Date.now() / 1000);

export class FakeStripe {
  account: Obj = {
    id: 'acct_fake1',
    object: 'account',
    business_profile: { name: 'Acme Test' },
    default_currency: 'usd',
  };
  /** Each list, newest first, the way Stripe lists. */
  data: Record<string, Obj[]> = {};
  failures: FakeFailure[] = [];
  /** Every call: method, path and query. */
  calls: { method: string; path: string; q: URLSearchParams }[] = [];
  /** Runs before a GET of one object is answered (to change things while a sync is running). */
  onGet: ((path: string) => Promise<void> | void) | null = null;
  /** True to let write probes through, like a key that can make changes. */
  canWrite = false;
  /** Stripe App tokens: the code that works, how many refreshes, and whether the grant was removed. */
  goodCode = 'ac_good';
  refreshes = 0;
  grantDead = false;
  /** Added to the balance /v1/balance reports (to make it differ from the transactions). */
  balanceOffset = 0;

  constructor() {
    this.reset();
  }

  reset() {
    const customers = Array.from({ length: 250 }, (_, i) => {
      const n = String(250 - i).padStart(3, '0');
      return {
        id: `cus_${n}`,
        object: 'customer',
        email: `c${n}@example.com`,
        name: `Customer ${n}`,
        currency: 'usd',
        created: NOW_S - 86_400 * 30 - i,
      };
    });
    const bts = [
      {
        id: 'txn_charge1',
        object: 'balance_transaction',
        type: 'charge',
        reporting_category: 'charge',
        source: 'ch_1',
        amount: 5000,
        fee: 175,
        net: 4825,
        currency: 'usd',
        status: 'available',
        available_on: NOW_S - 86_400 * 5,
        created: NOW_S - 86_400 * 7,
      },
      {
        id: 'txn_refund1',
        object: 'balance_transaction',
        type: 'refund',
        reporting_category: 'refund',
        source: 're_1',
        amount: -1000,
        fee: 0,
        net: -1000,
        currency: 'usd',
        status: 'available',
        available_on: NOW_S - 86_400 * 4,
        created: NOW_S - 86_400 * 6,
      },
      {
        id: 'txn_payout1',
        object: 'balance_transaction',
        type: 'payout',
        reporting_category: 'payout',
        source: 'po_1',
        amount: -3825,
        fee: 0,
        net: -3825,
        currency: 'usd',
        status: 'available',
        available_on: NOW_S - 86_400 * 3,
        created: NOW_S - 86_400 * 3,
      },
    ];
    const charge = {
      id: 'ch_1',
      object: 'charge',
      customer: 'cus_001',
      invoice: 'in_1',
      status: 'succeeded',
      amount: 5000,
      amount_refunded: 1000,
      currency: 'usd',
      paid: true,
      refunded: false,
      balance_transaction: 'txn_charge1',
      created: NOW_S - 86_400 * 7,
    };
    this.data = {
      products: [
        {
          id: 'prod_1',
          object: 'product',
          name: 'Pro',
          active: true,
          created: NOW_S - 86_400 * 90,
        },
      ],
      prices: [
        {
          id: 'price_1',
          object: 'price',
          product: 'prod_1',
          currency: 'usd',
          type: 'recurring',
          billing_scheme: 'per_unit',
          unit_amount: 5000,
          recurring: {
            interval: 'month',
            interval_count: 1,
            usage_type: 'licensed',
          },
          active: true,
          created: NOW_S - 86_400 * 90,
        },
      ],
      coupons: [],
      customers,
      subscriptions: [this.subscription('active')],
      invoices: [
        {
          id: 'in_1',
          object: 'invoice',
          customer: 'cus_001',
          subscription: 'sub_1',
          status: 'paid',
          billing_reason: 'subscription_create',
          collection_method: 'charge_automatically',
          currency: 'usd',
          created: NOW_S - 86_400 * 7,
          amount_due: 5000,
          amount_paid: 5000,
          amount_remaining: 0,
          subtotal: 5000,
          total: 5000,
          status_transitions: {
            finalized_at: NOW_S - 86_400 * 7,
            paid_at: NOW_S - 86_400 * 7,
          },
          lines: {
            object: 'list',
            has_more: false,
            data: [
              {
                id: 'il_1',
                object: 'line_item',
                type: 'subscription',
                subscription: 'sub_1',
                subscription_item: 'si_1',
                price: { id: 'price_1' },
                quantity: 1,
                amount: 5000,
                currency: 'usd',
                period: { start: NOW_S - 86_400 * 7, end: NOW_S + 86_400 * 23 },
              },
            ],
          },
        },
        {
          id: 'in_old',
          object: 'invoice',
          customer: 'cus_002',
          status: 'paid',
          currency: 'usd',
          created: NOW_S - 86_400 * 500,
          amount_due: 900,
          amount_paid: 900,
          amount_remaining: 0,
          subtotal: 900,
          total: 900,
          lines: { object: 'list', has_more: false, data: [] },
        },
      ],
      charges: [charge],
      refunds: [
        {
          id: 're_1',
          object: 'refund',
          charge: 'ch_1',
          amount: 1000,
          currency: 'usd',
          status: 'succeeded',
          reason: 'requested_by_customer',
          balance_transaction: 'txn_refund1',
          created: NOW_S - 86_400 * 6,
        },
      ],
      disputes: [],
      payouts: [
        {
          id: 'po_1',
          object: 'payout',
          amount: 3825,
          currency: 'usd',
          status: 'paid',
          type: 'bank_account',
          method: 'standard',
          arrival_date: NOW_S - 86_400 * 2,
          automatic: true,
          balance_transaction: 'txn_payout1',
          created: NOW_S - 86_400 * 3,
        },
      ],
      balance_transactions: bts,
      events: [],
      test_clocks: [],
    };
    this.failures = [];
    this.calls = [];
    this.onGet = null;
    this.canWrite = false;
    this.refreshes = 0;
    this.grantDead = false;
  }

  subscription(status: string): Obj {
    return {
      id: 'sub_1',
      object: 'subscription',
      customer: 'cus_001',
      status,
      currency: 'usd',
      created: NOW_S - 86_400 * 7,
      start_date: NOW_S - 86_400 * 7,
      current_period_start: NOW_S - 86_400 * 7,
      current_period_end: NOW_S + 86_400 * 23,
      cancel_at_period_end: false,
      canceled_at: status === 'canceled' ? NOW_S : undefined,
      ended_at: status === 'canceled' ? NOW_S : undefined,
      items: {
        object: 'list',
        has_more: false,
        data: [
          {
            id: 'si_1',
            object: 'subscription_item',
            subscription: 'sub_1',
            price: { id: 'price_1', object: 'price' },
            quantity: 1,
            created: NOW_S - 86_400 * 7,
          },
        ],
      },
    };
  }

  /** A signed-webhook-shaped event for an object. */
  event(id: string, type: string, object: Obj, createdS: number): Obj {
    return {
      id,
      object: 'event',
      type,
      created: createdS,
      livemode: false,
      account: this.account.id,
      data: { object },
    };
  }

  find(list: string, id: string): Obj | undefined {
    return this.data[list]?.find((o) => o.id === id);
  }

  failNext(f: Partial<FakeFailure> & Pick<FakeFailure, 'when' | 'error'>) {
    this.failures.push({ times: 1, ...f });
  }

  count(path: string, test: (q: URLSearchParams) => boolean = () => true) {
    return this.calls.filter((c) => c.path === path && test(c.q)).length;
  }

  readonly fetch = async (input: any, init?: any): Promise<Response> => {
    const url = new URL(
      typeof input === 'string' ? input : (input.url ?? String(input)),
    );
    const method = (init?.method ?? 'GET').toUpperCase();
    const q =
      method === 'POST'
        ? new URLSearchParams(String(init?.body ?? ''))
        : url.searchParams;
    const path = url.pathname;
    this.calls.push({ method, path, q });

    const failure = this.failures.find((f) => f.times > 0 && f.when(path, q));
    if (failure) {
      failure.times--;
      if (failure.error === 'network') throw new TypeError('fetch failed');
      return json(failure.error, {
        error: {
          type: failure.error === 429 ? 'rate_limit_error' : 'api_error',
          message: `fake ${failure.error}`,
        },
      });
    }

    if (method === 'POST' && path === '/v1/oauth/token') return this.token(q);
    if (method === 'POST') {
      if (this.canWrite)
        return json(400, {
          error: {
            type: 'invalid_request_error',
            message: 'Missing required param',
          },
        });
      return json(403, {
        error: {
          type: 'invalid_request_error',
          message: 'This key is read-only',
        },
      });
    }
    if (path === '/v1/account') return json(200, this.account);
    // The Stripe balance: everything the balance transactions added up to (B2 checks the books against it).
    if (path === '/v1/balance') {
      const sum = (this.data.balance_transactions ?? []).reduce(
        (t, b) => t + Number(b.net ?? 0),
        0,
      );
      return json(200, {
        object: 'balance',
        available: [{ amount: sum + this.balanceOffset, currency: 'usd' }],
        pending: [],
      });
    }

    if (LIST_PATHS[path]) {
      const page = this.list(LIST_PATHS[path], q);
      return page ? json(200, page) : missing();
    }

    const lines = path.match(/^\/v1\/invoices\/([^/]+)\/lines$/);
    if (lines) {
      const inv = this.find('invoices', decodeURIComponent(lines[1]));
      return inv ? json(200, inv.lines) : missing();
    }

    const one = path.match(/^\/v1\/([a-z_]+)\/([^/]+)$/);
    if (one && LIST_PATHS[`/v1/${one[1]}`]) {
      if (this.onGet) await this.onGet(path);
      const obj = this.find(
        LIST_PATHS[`/v1/${one[1]}`],
        decodeURIComponent(one[2]),
      );
      if (!obj) return missing();
      return json(200, this.expand(obj, q));
    }
    return missing();
  };

  private token(q: URLSearchParams): Response {
    const tokens = (n: number) => ({
      access_token: `at_${n}`,
      refresh_token: `rt_${n}`,
      stripe_user_id: this.account.id,
      livemode: false,
      scope: 'read_only',
      expires_in: 3600,
    });
    if (q.get('grant_type') === 'authorization_code') {
      return q.get('code') === this.goodCode
        ? json(200, tokens(1))
        : json(400, { error: 'invalid_grant', error_description: 'bad code' });
    }
    if (this.grantDead)
      return json(400, {
        error: 'invalid_grant',
        error_description: 'The grant was removed',
      });
    this.refreshes++;
    return json(200, tokens(this.refreshes + 1));
  }

  private expand(obj: Obj, q: URLSearchParams): Obj {
    const want = q.getAll('expand[]');
    const out = { ...obj };
    if (
      want.includes('balance_transaction') &&
      typeof out.balance_transaction === 'string'
    ) {
      out.balance_transaction =
        this.find('balance_transactions', out.balance_transaction) ??
        out.balance_transaction;
    }
    if (
      (want.includes('charge') || want.includes('data.charge')) &&
      typeof out.charge === 'string'
    ) {
      out.charge = this.find('charges', out.charge) ?? out.charge;
    }
    return out;
  }

  private list(name: string, q: URLSearchParams) {
    let all = [...(this.data[name] ?? [])];
    for (const key of ['customer', 'charge', 'subscription', 'test_clock']) {
      const v = q.get(key);
      if (v)
        all = all.filter(
          (o) => (typeof o[key] === 'object' ? o[key]?.id : o[key]) === v,
        );
    }
    const payout = q.get('payout');
    if (payout)
      all = all.filter((o) => o.type !== 'payout' || o.source === payout);
    const gte = q.get('created[gte]');
    const lt = q.get('created[lt]');
    if (gte) all = all.filter((o) => o.created >= Number(gte));
    if (lt) all = all.filter((o) => o.created < Number(lt));

    const limit = Math.min(Number(q.get('limit') ?? 10), 100);
    const after = q.get('starting_after');
    const before = q.get('ending_before');
    let data: Obj[];
    let hasMore: boolean;
    if (before) {
      const i = all.findIndex((o) => o.id === before);
      if (i < 0) return null;
      const newer = all.slice(0, i);
      data = newer.slice(-limit);
      hasMore = newer.length > limit;
    } else {
      const i = after ? all.findIndex((o) => o.id === after) : -1;
      const rest = all.slice(i + 1);
      data = rest.slice(0, limit);
      hasMore = rest.length > limit;
    }
    const expandCharge = q.getAll('expand[]').includes('data.charge');
    if (expandCharge)
      data = data.map((o) =>
        this.expand(o, new URLSearchParams('expand[]=charge')),
      );
    return { object: 'list', data, has_more: hasMore, url: `/v1/${name}` };
  }
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'request-id': 'req_fake' },
  });
}

function missing(): Response {
  return json(404, {
    error: {
      type: 'invalid_request_error',
      code: 'resource_missing',
      message: 'No such object',
    },
  });
}
