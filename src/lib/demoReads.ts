import "server-only";
import { DEMO_TABLES, demoRead } from "./demo.ts";
import { clientIp, ipHash, limit } from "./rate.ts";
import { retryResult } from "./retry.ts";
import { adminClient, errorResponse, HttpError } from "./serverAuth.ts";

// What /api/demo answers: the reads in DEMO_READS, asked of one database function (demo_read) that only knows the demo's
// workspace. Anyone can call this, so an answer is kept for a few minutes and shared, two people asking the same thing
// at once make one database call, and only questions nobody asked lately count against the limits.

const KEEP_MS = 5 * 60_000;
/** Answers are JSON text; together they stay under this many characters, so the server's memory does too. */
const MAX_KEPT = 16_000_000;
const MAX_BODY = 4_000;
/** New questions in 5 minutes: one page asks about ten. */
const EACH = 300;
const EVERYONE = 3_000;

const kept = new Map<string, { text: string; until: number }>();
const asking = new Map<string, Promise<string>>();
let size = 0;

/** Clear what's kept (tests). */
export function forgetDemo() {
  kept.clear();
  asking.clear();
  size = 0;
}

function drop(key: string) {
  size -= kept.get(key)?.text.length ?? 0;
  kept.delete(key);
}

function keep(key: string, text: string, now: number) {
  drop(key);
  if (text.length > MAX_KEPT / 8) return;
  kept.set(key, { text, until: now + KEEP_MS });
  size += text.length;
  // The oldest go first: a Map keeps the order things were added in.
  for (const k of kept.keys()) {
    if (size <= MAX_KEPT) break;
    drop(k);
  }
}

async function ask(fn: string, args: Record<string, unknown>): Promise<string> {
  const { data, error } = await retryResult(() => adminClient().rpc("demo_read", { p_fn: fn, p_args: args }), { tries: 3, baseMs: 200 });
  if (!error) return JSON.stringify(data ?? null);
  if (error.code === "P0002") throw new HttpError(503, "The demo is being set up. Try again in a minute.");
  // A question the function itself turns down, such as a range that's too long. Nothing in the demo is private.
  if (error.code === "P0001") throw new HttpError(400, error.message);
  console.error(`demo_read ${fn} failed:`, error.message);
  throw new HttpError(500, "Couldn't load the demo. Try again.");
}

async function answer(request: Request, fn: string, args: Record<string, unknown>): Promise<string> {
  const key = `${fn}:${JSON.stringify(args)}`;
  const had = kept.get(key);
  if (had && had.until > Date.now()) return had.text;
  let run = asking.get(key);
  if (!run) {
    run = (async () => {
      const [mine, all] = await Promise.all([limit(`demo:${ipHash(clientIp(request.headers))}`, EACH, 300), limit("demo:all", EVERYONE, 300)]);
      if (!mine || !all) throw new HttpError(429, "The demo is busy. Try again in a few minutes.");
      const text = await ask(fn, args);
      keep(key, text, Date.now());
      return text;
    })().finally(() => asking.delete(key));
    asking.set(key, run);
  }
  return run;
}

/** Answer one request in the shape supabase-js reads: `path` is what follows /rest/v1/. */
export async function answerDemo(request: Request, path: string[]): Promise<Response> {
  try {
    const table = request.method === "GET" && path.length === 1 && (DEMO_TABLES as readonly string[]).includes(path[0]!);
    const call = request.method === "POST" && path.length === 2 && path[0] === "rpc" && !(DEMO_TABLES as readonly string[]).includes(path[1]!);
    if (!table && !call) throw new HttpError(404, "Not in the demo.");
    let body: unknown = null;
    if (call) {
      if (Number(request.headers.get("content-length")) > MAX_BODY) throw new HttpError(413, "Not in the demo.");
      const text = await request.text();
      if (text.length > MAX_BODY) throw new HttpError(413, "Not in the demo.");
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        throw new HttpError(400, "Not in the demo.");
      }
    }
    const read = demoRead(path.at(-1)!, body);
    if (!read) throw new HttpError(400, "Not in the demo.");
    let text = await answer(request, read.fn, read.args);
    // .maybeSingle() and .single() ask for the one row on its own.
    if (table && request.headers.get("accept")?.includes("vnd.pgrst.object")) text = JSON.stringify((JSON.parse(text) as unknown[])[0] ?? null);
    return new Response(text, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (e) {
    if (!(e instanceof HttpError)) return errorResponse(e);
    // supabase-js reads an error's text from `message`.
    return Response.json({ message: e.message }, { status: e.status, headers: { "Cache-Control": "no-store" } });
  }
}
