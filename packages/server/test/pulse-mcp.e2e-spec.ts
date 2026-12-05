// PulseARR B8: the MCP server, end to end, with the official MCP client over HTTP. Signs in with an API key made for
// the test, lists the tools, calls them, and checks that a missing or revoked key is turned away.
import http = require('http');
import { AddressInfo } from 'net';
import request = require('supertest');
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { PulseMcpService } from '../src/modules/PulseMcp/PulseMcp.service';
import { app, AuthorizationHeader, orgainzationId } from './init-app-test';

type Obj = Record<string, any>;

let server: http.Server;
let url: URL;
let key: string;
let keyId: number;
let client: Client;

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('organization-id', orgainzationId)
    .set('Authorization', AuthorizationHeader);

const connect = async (apiKey: string) => {
  const c = new Client({ name: 'pulse-mcp-test', version: '1.0.0' });
  await c.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: { headers: { Authorization: `Bearer ${apiKey}` } },
    }),
  );
  return c;
};

const json = (r: Obj) => JSON.parse((r.content as Obj[])[0].text);

describe('PulseARR MCP server (e2e)', () => {
  beforeAll(async () => {
    // The MCP client needs a real address: serve the app on a free port for this test.
    server = http.createServer(app.getHttpAdapter().getInstance());
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    url = new URL(
      `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`,
    );
    const res = await authed(api().post('/api-keys/generate')).send({
      name: 'MCP test',
    });
    expect(res.status).toBe(201);
    key = res.body.key;
    keyId = res.body.id;
    client = await connect(key);
  });

  it('says who it is, and how to use the numbers', () => {
    expect(client.getServerVersion()?.name).toBe('pulsearr-books');
    expect(client.getServerCapabilities()?.tools).toBeTruthy();
    const instructions = client.getInstructions() ?? '';
    expect(instructions).toContain('Read-only');
    expect(instructions).toContain('calculate');
  });

  it('lists the read-only tools, each with a schema', async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    for (const name of [
      'calculate',
      'get_saas_metrics',
      'get_customers_by_mrr',
      'get_month_changes',
      'get_deferred_revenue',
      'get_month_end_close',
      'search_business_records',
      'get_financial_summary',
    ])
      expect(names).toContain(name);
    for (const t of tools) {
      expect(t.description).toBeTruthy();
      expect(t.inputSchema.type).toBe('object');
      expect(t.annotations?.readOnlyHint).toBe(true);
      expect(t.annotations?.destructiveHint).toBe(false);
    }
    const calc = tools.find((t) => t.name === 'calculate')!;
    expect(calc.inputSchema.required).toContain('expression');
  });

  it('runs a tool and returns its result as JSON', async () => {
    const r = (await client.callTool({
      name: 'calculate',
      arguments: { expression: '(51000 - 47500) / 47500 * 100' },
    })) as Obj;
    expect(r.isError).toBe(false);
    expect(json(r).result).toBeCloseTo(7.368421, 5);
  });

  it('reads the books in the key owner’s company', async () => {
    const r = (await client.callTool({
      name: 'get_month_changes',
      arguments: { month: '2018-03' },
    })) as Obj;
    expect(r.isError).toBe(false);
    const facts = json(r);
    expect(facts.month).toBe('2018-03');
    expect(facts.previousMonth).toBe('2018-02');
    const close = (await client.callTool({
      name: 'get_month_end_close',
      arguments: { month: '2018-03' },
    })) as Obj;
    expect(close.isError).toBe(false);
    expect(Array.isArray(json(close).checks)).toBe(true);
  });

  it('says so when the arguments are wrong or the tool does not exist', async () => {
    const bad = (await client.callTool({
      name: 'get_month_changes',
      arguments: { month: 'March' },
    })) as Obj;
    expect(bad.isError).toBe(true);
    expect(bad.content[0].text).toContain("arguments don't fit");
    const none = (await client.callTool({
      name: 'delete_everything',
      arguments: {},
    })) as Obj;
    expect(none.isError).toBe(true);
    expect(none.content[0].text).toContain('no tool called');
  });

  it('turns away requests without a key', async () => {
    const res = await request(server)
      .post('/mcp')
      .set('Accept', 'application/json, text/event-stream')
      .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(res.status).toBe(401);
  });

  it('has no sessions: GET and DELETE are refused', async () => {
    const get = await request(server)
      .get('/mcp')
      .set('Authorization', `Bearer ${key}`);
    expect(get.status).toBe(405);
    const del = await request(server)
      .delete('/mcp')
      .set('Authorization', `Bearer ${key}`);
    expect(del.status).toBe(405);
  });

  it('needs a role that can read reports', () => {
    expect(PulseMcpService.canUse(undefined)).toBe(false);
    expect(PulseMcpService.canUse({ can: () => false } as any)).toBe(false);
    expect(PulseMcpService.canUse({ can: () => true } as any)).toBe(true);
  });

  it('turns the key away once it is revoked', async () => {
    const res = await authed(api().put(`/api-keys/${keyId}/revoke`));
    expect(res.status).toBe(200);
    await expect(connect(key)).rejects.toThrow();
  });

  // Inside the describe block: the app is still running here (the top-level afterAll in init-app-test closes it).
  afterAll(async () => {
    await client?.close().catch(() => undefined);
    if (keyId) await authed(api().put(`/api-keys/${keyId}/revoke`));
    await new Promise((done) => server?.close(done));
  });
});
