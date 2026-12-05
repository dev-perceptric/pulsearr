// PulseARR B7: Pulse, the analyst, end to end. Two months long before the test company's other data (February and
// March 2018), with income and costs paid through a bank account made for the test. Checks the "what changed" facts,
// the monthly note (Claude's note, a retry, the note written without AI), the notes API, the analyst's tools, and the
// number check on assistant answers. Claude is replaced by stand-ins: no request leaves the test.
import request = require('supertest');
import { ConfigService } from '@nestjs/config';
import { ClsService } from 'nestjs-cls';
import { MockLanguageModelV3 } from 'ai/test';
import { AiAssistantService } from '../src/modules/AiAssistant/AiAssistant.service';
import { PulseAnalystDataService } from '../src/modules/PulseAnalyst/services/PulseAnalystData.service';
import {
  NoteWriter,
  PulseAnalystNotesService,
} from '../src/modules/PulseAnalyst/services/PulseAnalystNotes.service';
import { PulseAnalystToolsService } from '../src/modules/PulseAnalyst/tools/PulseAnalystTools.service';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';

type Obj = Record<string, any>;

const MONTH = '2018-03';
const PREV = '2018-02';
const OFFICE = 1020;
const SERVICE_INCOME = 1026;
const REF = 'analyst-test';

let cls: ClsService;
let data: PulseAnalystDataService;
let notes: PulseAnalystNotesService;
let tools: PulseAnalystToolsService;
let bankId: number;

const inOrg = <T>(fn: () => Promise<T>): Promise<T> =>
  cls.run(async () => {
    cls.set('organizationId', orgainzationId);
    cls.set('userId', authenticatedUserId);
    await cls.resolveProxyProviders();
    return fn();
  });

const rows = (sql: string, args: unknown[] = []) =>
  inOrg(async () => {
    const out = (await data.knex().raw(sql, args))[0];
    return (Array.isArray(out) ? out : []).map((r: Obj) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]),
      ),
    ) as Obj[];
  });

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('organization-id', orgainzationId)
    .set('Authorization', AuthorizationHeader);

/** A posted journal: money in (income) or out (a cost) of the test bank account. */
const journal = async (date: string, amount: number, accountId: number) => {
  const income = accountId === SERVICE_INCOME;
  const res = await authed(api().post('/manual-journals')).send({
    date,
    reference: REF,
    journalNumber: `${REF}-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
    publish: true,
    entries: [
      {
        index: 1,
        accountId: bankId,
        debit: income ? amount : 0,
        credit: income ? 0 : amount,
      },
      {
        index: 2,
        accountId,
        debit: income ? 0 : amount,
        credit: income ? amount : 0,
      },
    ],
  });
  if (res.status !== 201) console.log(JSON.stringify(res.body));
  expect(res.status).toBe(201);
};

const writer = (
  answers: Array<string | Error>,
): NoteWriter & { calls: number } => {
  const w = {
    name: 'stand-in',
    calls: 0,
    write: async () => {
      const a = answers[Math.min(w.calls, answers.length - 1)];
      w.calls += 1;
      if (a instanceof Error) throw a;
      return a;
    },
  };
  return w;
};

const GOOD = `Profit rose to $3,800 in March 2018, up $1,800 from $2,000 in February. Revenue was $5,000.

**Top three reasons**

1. Service income went up by $2,000.
2. Office costs went up by $200.`;

async function cleanUp() {
  const journals = await rows(
    'SELECT id FROM MANUAL_JOURNALS WHERE reference = ?',
    [REF],
  );
  for (const { id } of journals) {
    const r = await authed(api().delete(`/manual-journals/${id}`));
    if (r.status >= 300)
      console.log('journal', r.status, JSON.stringify(r.body));
  }
  for (const { id } of await rows(
    "SELECT id FROM ACCOUNTS WHERE name LIKE 'Analyst test bank%'",
  )) {
    const d = await authed(api().delete(`/accounts/${id}`));
    if (d.status >= 300) console.log('acct', d.status, JSON.stringify(d.body));
  }
  await rows('DELETE FROM PULSE_ANALYST_NOTES WHERE month IN (?, ?)', [
    MONTH,
    PREV,
  ]);
}

describe('PulseARR analyst (e2e)', () => {
  beforeAll(async () => {
    cls = app.get(ClsService);
    data = app.get(PulseAnalystDataService, { strict: false });
    notes = app.get(PulseAnalystNotesService, { strict: false });
    tools = app.get(PulseAnalystToolsService, { strict: false });
    await cleanUp();
    const res = await authed(api().post('/accounts')).send({
      name: `Analyst test bank ${Date.now()}`,
      accountType: 'bank',
      code: `A${String(Date.now()).slice(-5)}`,
    });
    if (res.status !== 201) console.log(JSON.stringify(res.body));
    expect(res.status).toBe(201);
    bankId = res.body.id;
    // February: $3,000 in, $1,000 of office costs. March: $5,000 in, $1,200 of office costs.
    await journal(`${PREV}-05`, 3000, SERVICE_INCOME);
    await journal(`${PREV}-20`, 1000, OFFICE);
    await journal(`${MONTH}-10`, 5000, SERVICE_INCOME);
    await journal(`${MONTH}-15`, 1200, OFFICE);
  });

  it('works out what changed: profit, burn, and the top reasons', async () => {
    const f = await inOrg(() => data.facts(MONTH));
    expect(f.month).toBe(MONTH);
    expect(f.previousMonth).toBe(PREV);
    expect(f.profit.current).toBe(3800);
    expect(f.profit.previous).toBe(2000);
    expect(f.profit.change).toBe(1800);
    // Burn is cash out minus cash in: negative when cash went up.
    expect(f.burn.current).toBe(-3800);
    expect(f.burn.previous).toBe(-2000);
    expect(f.reasons.length).toBeGreaterThan(0);
    expect(f.reasons.length).toBeLessThanOrEqual(3);
    const top = f.reasons[0];
    expect(top.change).toBe(2000);
    expect(top.current).toBe(5000);
    // The same account moving cash the same way is not listed twice.
    const labels = f.reasons.map((r) => `${r.metric}:${r.label}`);
    expect(new Set(f.reasons.map((r) => r.label)).size).toBe(labels.length);
  });

  it("keeps Claude's note when every number in it is in the facts", async () => {
    const facts = await inOrg(() => data.facts(MONTH));
    const w = writer([GOOD]);
    const n = await notes.compose(facts, w);
    expect(w.calls).toBe(1);
    expect(n.source).toBe('claude');
    expect(n.note).toBe(GOOD);
    expect(n.unverified).toEqual([]);
    expect(n.checked).toBeGreaterThanOrEqual(5);
    expect(n.error).toBeNull();
  });

  it('asks again when a number is not in the facts, and keeps the second note', async () => {
    const facts = await inOrg(() => data.facts(MONTH));
    const w = writer([
      `Profit rose to $3,800, up 95%. Costs were $9,999.`,
      GOOD,
    ]);
    const n = await notes.compose(facts, w);
    expect(w.calls).toBe(2);
    expect(n.source).toBe('claude');
    expect(n.note).toBe(GOOD);
  });

  it('writes the note from the facts alone when Claude gets numbers wrong twice', async () => {
    const facts = await inOrg(() => data.facts(MONTH));
    const w = writer(['Costs were $9,999.']);
    const n = await notes.compose(facts, w);
    expect(w.calls).toBe(2);
    expect(n.source).toBe('plain');
    expect(n.unverified).toEqual(['$9,999']);
    expect(n.error).toContain('$9,999');
    expect(n.note).toContain('**Top reasons**');
    expect(n.note).toContain('3,800');
  });

  it('writes the note from the facts alone when Claude cannot be reached, or AI is off', async () => {
    const facts = await inOrg(() => data.facts(MONTH));
    const down = await notes.compose(facts, writer([new Error('overloaded')]));
    expect(down.source).toBe('plain');
    expect(down.error).toContain('overloaded');
    const off = await notes.compose(facts, null);
    expect(off.source).toBe('plain');
    expect(off.error).toBeNull();
    expect(off.unverified).toEqual([]);
  });

  it('writes, lists and reads notes through the API', async () => {
    const spy = jest.spyOn(notes, 'writer').mockReturnValue(writer([GOOD]));
    try {
      const w = await authed(api().post(`/pulse-analyst/notes/${MONTH}`));
      expect(w.status).toBe(200);
      expect(w.body.note.month).toBe(MONTH);
      expect(w.body.note.source).toBe('claude');
      expect(w.body.note.model).toBe('stand-in');
      expect(w.body.note.facts.profit.current).toBe(3800);

      // Writing again replaces the note.
      spy.mockReturnValue(null);
      const again = await authed(api().post(`/pulse-analyst/notes/${MONTH}`));
      expect(again.status).toBe(200);
      expect(again.body.note.source).toBe('plain');

      const list = await authed(api().get('/pulse-analyst/notes'));
      expect(list.status).toBe(200);
      expect(list.body.last_month).toMatch(/^\d{4}-\d{2}$/);
      const mine = (list.body.notes as Obj[]).filter((n) => n.month === MONTH);
      expect(mine).toHaveLength(1);
      expect(mine[0].source).toBe('plain');

      const one = await authed(api().get(`/pulse-analyst/notes/${MONTH}`));
      expect(one.status).toBe(200);
      expect(one.body.note.facts.burn.current).toBe(-3800);
      const none = await authed(api().get(`/pulse-analyst/notes/${PREV}`));
      expect(none.body.note).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });

  it('refuses a month that is not over, or is not a month', async () => {
    const thisMonth = await inOrg(() => data.thisMonth());
    const now = await authed(api().post(`/pulse-analyst/notes/${thisMonth}`));
    expect(now.status).toBe(400);
    const bad = await authed(api().post('/pulse-analyst/notes/march'));
    expect(bad.status).toBe(400);
  });

  describe('tools', () => {
    const ctx = () => ({
      organizationId: orgainzationId,
      userId: authenticatedUserId,
      canReadProfitLoss: true,
    });
    const call = (set: Obj, name: string, input: Obj) =>
      set[name].execute(input, { toolCallId: 't1', messages: [] });

    it('has the read-only tools, and leaves out money by account without the profit and loss report', () => {
      expect(Object.keys(tools.build(ctx())).sort()).toEqual([
        'calculate',
        'get_customers_by_mrr',
        'get_deferred_revenue',
        'get_month_changes',
        'get_month_end_close',
        'get_saas_metrics',
      ]);
      expect(
        Object.keys(tools.build({ ...ctx(), canReadProfitLoss: false })),
      ).not.toContain('get_month_changes');
    });

    it('calculates, and says why when it cannot', async () => {
      const set = tools.build(ctx());
      expect(
        (
          await call(set, 'calculate', {
            expression: '(3800 - 2000) / 2000 * 100',
          })
        ).result,
      ).toBe(90);
      expect(
        (await call(set, 'calculate', { expression: '1 / 0' })).error,
      ).toBe('Division by zero.');
    });

    it('reads what changed in the company of the person asking', async () => {
      // Called outside any request, as tools are while an answer streams.
      const r = await call(tools.build(ctx()), 'get_month_changes', {
        month: MONTH,
      });
      expect(r.profit.current).toBe(3800);
      expect(r.reasons.length).toBeGreaterThan(0);
    });

    it('reads the close checklist, the metrics, the customers and deferred revenue without failing', async () => {
      const set = tools.build(ctx());
      const close = await call(set, 'get_month_end_close', { month: MONTH });
      expect(close.month).toBe(MONTH);
      expect(Array.isArray(close.checks)).toBe(true);
      for (const name of [
        'get_saas_metrics',
        'get_customers_by_mrr',
        'get_deferred_revenue',
      ]) {
        const r = await call(set, name, {});
        expect(r).toBeTruthy();
        if (r.error) console.log(name, r.error);
        expect(r.error).toBeUndefined();
      }
    });
  });

  it('checks every number in an assistant answer against what the tools returned', async () => {
    const service = app.get(AiAssistantService, { strict: false });
    const config = app.get(ConfigService);
    const usage = {
      inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 5, text: 5, reasoning: 0 },
    };
    const model = new MockLanguageModelV3({
      doStream: [
        {
          stream: new ReadableStream({
            start(c) {
              c.enqueue({ type: 'stream-start', warnings: [] });
              c.enqueue({
                type: 'tool-call',
                toolCallId: 'call-1',
                toolName: 'calculate',
                input: JSON.stringify({ expression: '5000 - 1200' }),
              });
              c.enqueue({
                type: 'finish',
                finishReason: { unified: 'tool-calls', raw: 'tool_use' },
                usage,
              });
              c.close();
            },
          }),
        },
        {
          stream: new ReadableStream({
            start(c) {
              c.enqueue({ type: 'stream-start', warnings: [] });
              c.enqueue({ type: 'text-start', id: 'x' });
              c.enqueue({
                type: 'text-delta',
                id: 'x',
                delta:
                  'Profit was $3,800 on revenue of $5,000. Costs were $4,250.',
              });
              c.enqueue({ type: 'text-end', id: 'x' });
              c.enqueue({
                type: 'finish',
                finishReason: { unified: 'stop', raw: 'end_turn' },
                usage,
              });
              c.close();
            },
          }),
        },
      ],
    });
    const before = (service as any).model;
    (service as any).model = model;
    const get = config.get.bind(config);
    const spy = jest
      .spyOn(config, 'get')
      .mockImplementation((key: string, ...rest: any[]) =>
        key === 'ai.enabled' ? true : (get as any)(key, ...rest),
      );
    try {
      const conv = await authed(api().post('/ai/conversations'));
      expect(conv.status).toBe(201);
      const id = conv.body.id;
      const chat = await authed(api().post('/ai/chat')).send({
        conversationId: id,
        messages: [
          {
            id: 'u1',
            role: 'user',
            parts: [
              { type: 'text', text: 'What was profit on revenue of $5,000?' },
            ],
          },
        ],
      });
      expect(chat.status).toBe(200);
      const saved = await authed(api().get(`/ai/conversations/${id}`));
      expect(saved.status).toBe(200);
      const answer = (saved.body.messages as Obj[]).find(
        (m) => m.role === 'assistant',
      )!;
      const check = answer.metadata.numberCheck ?? answer.metadata.number_check;
      // $3,800 came from the calculator and $5,000 from the question. $4,250 came from nowhere.
      expect(check.checked).toBe(3);
      expect(check.unverified).toEqual(['$4,250']);
      await authed(api().delete(`/ai/conversations/${id}`));
    } finally {
      spy.mockRestore();
      (service as any).model = before;
    }
  });

  // Inside the describe block: the app is still running here (the top-level afterAll in init-app-test closes it).
  afterAll(async () => {
    await cleanUp();
    jest.restoreAllMocks();
  });
});
