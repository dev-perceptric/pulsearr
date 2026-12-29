// The page on connecting an AI app is built from homepage/mcp.ts into site/mcp/index.html. These check that the saved file is the
// built one, that its links work, and that the tools and limits on it are the server's.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ADDRESS, HELP, TOOLS } from "../homepage/mcp.ts";
import { mcp } from "../scripts/homepage.mjs";
import { SCOPE, serverMetadata } from "../src/lib/mcp/oauth.ts";
import { between, latest, read, wordsOf } from "./doc.ts";

const html = read("site/mcp/index.html");
const words = wordsOf(html);
const says = (text: string) => assert.ok(words.includes(text), text);

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await mcp()) === html, "site/mcp/index.html is out of date");
});

test("every link goes somewhere real, and the homepage leads here", () => {
  const home = read("site/index.html");
  const ids = (page: string, before: string) => between(page, ' id="', '"').map((id) => `${before}${id}`);
  const app = "https://app.pulsearr.com";
  const real = new Set(["/", "/blog/", "/privacy/", "/terms/", `${app}/`, `${app}/demo`, `${app}/signup`, `mailto:${HELP}`, "https://claude.ai/customize/connectors", "https://chatgpt.com/plugins", ...ids(html, "#"), ...ids(home, "/#")]);
  assert.deepEqual(between(html, "<a ", ">").map((tag) => between(tag, 'href="', '"')[0]!).filter((link) => !real.has(link)), []);
  assert.ok(home.includes('href="/mcp/"'));
  assert.ok(!html.includes("<script"));
  assert.equal(between(html, "<h1", ">").length, 1);
  assert.ok(existsSync("site/favicon.ico"));
});

test("the tools on the page are the server's", () => {
  const server = between(read("src/lib/mcp/tools.ts"), '  tool("', '"');
  assert.deepEqual(TOOLS.map(([name]) => name), server);
  says(`has ${server.length} tools`);
});

test("the address and the limits are the server's", () => {
  const route = read("src/app/mcp/route.ts");
  assert.equal(ADDRESS, "https://app.pulsearr.com/mcp");
  assert.equal(SCOPE, "read");
  assert.deepEqual(serverMetadata("x").scopes_supported, ["read"]);
  assert.ok(route.includes("`mcp:${session.id}`, 120, 60"));
  says("120 requests a minute");
  assert.ok(read("src/lib/mcp/tools.ts").includes("Pages go back 90 days"));
  says("go back 90 days");
  assert.ok(latest("mcp_issue").includes("interval '60 days'"));
  says("60 days without use");
});
