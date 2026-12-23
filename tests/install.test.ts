// The guides and the code for putting the script on a website (src/components/installGuides.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { agentLinks, agentPrompt, GUIDES, guideOf, nextLayout, nextScript, noVisit, pageScript, snippets, tagManagerScript, type Install } from "../src/components/installGuides.ts";

const APP = "https://app.pulsearr.com";
const o: Install = { app: APP, key: "pa_0123456789abcdef0123456789abcdef" };
const LONGEST_DOMAIN = `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;

/** Runs the lines of a tag in a page that keeps what's added to its head. */
function page(code: string) {
  const added: { src: string; attrs: Record<string, string> }[] = [];
  const window: Record<string, unknown> = {};
  const document = {
    createElement: () => {
      const el = { src: "", attrs: {} as Record<string, string>, setAttribute: (k: string, v: string) => void (el.attrs[k] = v) };
      return el;
    },
    head: { appendChild: (el: (typeof added)[number]) => void added.push(el) },
  };
  // In a browser, what's on window can be called by its name alone.
  const ctx = vm.createContext(Object.defineProperty({ window, document }, "pulsearr", { get: () => window.pulsearr }));
  vm.runInContext(code, ctx);
  return { added, window: window as { pulsearr: ((...a: unknown[]) => void) & { q?: unknown[] } } };
}
const inside = (html: string) => /^<script>([\s\S]*?)<\/script>/.exec(html)![1]!; // e.g. "<script>a()</script>" gives "a()"

test("every version of the script names this website and this server, and waits only when asked", () => {
  for (const code of [pageScript, nextScript, nextLayout, tagManagerScript]) {
    assert.ok(code(o).includes(o.key) && code(o).includes(`${APP}/js/pulse.js`), code.name);
    assert.ok(!code(o).includes("consent") && code({ ...o, wait: true }).includes("data-consent"), code.name);
  }
  assert.ok(pageScript(o).includes(`<script defer data-site="${o.key}" src="${APP}/js/pulse.js"></script>`));
});

test("calls made before the script has loaded are kept, in every version", () => {
  const react = /__html: `([^`]*)`/.exec(nextScript(o))![1]!; // e.g. "__html: `a()`" gives "a()"
  for (const code of [inside(pageScript(o)), react, inside(tagManagerScript(o))]) {
    const { window } = page(code);
    window.pulsearr("identify", { user_id: "u1" });
    assert.equal(window.pulsearr.q?.length, 1);
  }
});

test("Tag Manager's version puts the key on the script it adds", () => {
  const attrs = { "data-site": o.key };
  assert.deepEqual(page(inside(tagManagerScript(o))).added.map((s) => ({ src: s.src, attrs: s.attrs })), [{ src: `${APP}/js/pulse.js`, attrs }]);
  assert.deepEqual(page(inside(tagManagerScript({ ...o, wait: true }))).added[0]!.attrs, { ...attrs, "data-consent": "wait" });
});

test("nothing in the React version takes the name pulsearr as an id, which would hide the function", () => {
  assert.ok(!/id="pulsearr"|next\/script/.test(nextLayout(o)));
});

test("every guide says what it takes, ends by checking, and has its marks in pairs", () => {
  assert.equal(new Set(GUIDES.map((g) => g.value)).size, GUIDES.length);
  for (const g of GUIDES) {
    assert.ok(g.before && g.steps.length >= 4 && g.stuck.length, g.label);
    assert.match(g.steps.at(-1)!.do, /`pulse\.js`/, `${g.label} ends with a check`);
    const words = [g.before, ...g.steps.flatMap((s) => [s.do, s.why ?? "", ...(s.list ?? []).flat()]), ...g.stuck.flat()];
    for (const w of [...words, ...noVisit("acme.com").flat()]) assert.ok(w.split("**").length % 2 && w.split("`").length % 2, w);
    if (g.help) assert.equal(new URL(g.help.href).protocol, "https:");
  }
  assert.equal(guideOf("gone"), GUIDES[0]);
});

test("the prompt carries everything an agent needs", () => {
  const p = agentPrompt({ ...o, domain: "acme.com" });
  for (const part of ["acme.com", pageScript(o), nextScript(o), "user_id", 'pulsearr("reset")', "pulsearr_visitor_id", "script-src and connect-src", "until I say so", "If the site asks"]) assert.ok(p.includes(part), part);
  assert.ok(agentPrompt({ ...o, wait: true, domain: "acme.com" }).includes("My website asks before using cookies"));
});

test("the prompt fits in the agents' links, for the longest address there is", () => {
  const CLAUDE_LETTERS = 5000;
  const GROK_ADDRESS = 8000;
  for (const wait of [false, true]) {
    const p = agentPrompt({ ...o, wait, domain: LONGEST_DOMAIN });
    const [claude, grok] = agentLinks(p);
    assert.ok(p.length < CLAUDE_LETTERS, String(p.length));
    assert.ok(grok!.href.length < GROK_ADDRESS, String(grok!.href.length));
    assert.equal(new URL(claude!.href).searchParams.get("q"), p);
    assert.equal(new URL(grok!.href).searchParams.get("text"), p);
  }
});

test("Settings lists each piece of code once", () => {
  const list = snippets(o);
  assert.equal(new Set(list.map((s) => s.code)).size, list.length);
  assert.ok(list[0]!.code === pageScript(o));
});
