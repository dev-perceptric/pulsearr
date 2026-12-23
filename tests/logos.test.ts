import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { flagOf, logoOf, LOGOS } from "../src/components/logos.ts";
import { agentLinks, GUIDES } from "../src/components/installGuides.ts";
import { deviceOf, touchOf } from "../src/lib/visits.ts";

const code = readFileSync("src/lib/visits.ts", "utf8");

test("every logo in the list is in public/logos, and the other way around", () => {
  const named = new Set(Object.values(LOGOS).flatMap((list) => Object.values(list)));
  assert.deepEqual([...named].sort(), readdirSync("public/logos").sort());
});

test("every source visits.ts knows has a logo", () => {
  const names = [...code.matchAll(/^ {2}\["([^"]+)", "[A-Z][^"]*", \//gm)].map((m) => m[1]!);
  const clicks = [...code.slice(code.indexOf("CLICK_IDS"), code.indexOf("export const TAGS")).matchAll(/\["\w+", "([^"]+)"\]/g)].map((m) => m[1]!);
  assert.ok(names.length > 30 && clicks.length > 8);
  assert.deepEqual([...new Set([...names, ...clicks])].filter((n) => !logoOf("source", n)), []);
  assert.equal(logoOf("source", touchOf(new URL("https://a.com/?ref=producthunt"), null).source), "/logos/product-hunt.svg");
});

test("every browser and system visits.ts can name has a logo", () => {
  const body = code.slice(code.indexOf("export function deviceOf"), code.indexOf("const text ="));
  const list = (key: string) => [...body.slice(body.indexOf(`${key}: pick(`)).split("]]")[0]!.matchAll(/\/i?, "([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(list("browser").length > 10 && list("os").length > 4);
  assert.deepEqual(list("browser").filter((n) => !logoOf("browser", n)), []);
  assert.deepEqual(list("os").filter((n) => !logoOf("os", n)), []);
  const phone = deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
  assert.deepEqual([logoOf("browser", phone.browser), logoOf("os", phone.os)], ["/logos/safari.svg", "/logos/apple.svg"]);
});

test("every website builder has a logo", () => {
  assert.deepEqual(GUIDES.filter((g) => !logoOf("builder", g.value)), []);
  assert.deepEqual(agentLinks("hi").filter((a) => !logoOf("tool", a.name)), []);
});

test("every country with a name today has a flag", () => {
  const named = new Intl.DisplayNames("en-US", { type: "region" });
  // Codes that stopped being used, and ones that were never a country.
  const gone = "BU CS DD DY EZ HV NH QO RH TP VD XA XB YD ZR ZZ".split(" ");
  const missing: string[] = [];
  for (let a = 65; a < 91; a++)
    for (let b = 65; b < 91; b++) {
      const c = String.fromCharCode(a, b);
      if (named.of(c) !== c && !gone.includes(c) && !existsSync(`public${flagOf(c)}`)) missing.push(c);
    }
  assert.deepEqual(missing, []);
});

test("a name or code that isn't one gets no address", () => {
  for (const n of ["", null, undefined, "Nobody", "constructor", "__proto__"]) assert.equal(logoOf("source", n), null);
  for (const c of ["", null, undefined, "de", "DEU", "../x", "D/"]) assert.equal(flagOf(c), null);
});

test("no logo or flag carries a script or loads anything from elsewhere", () => {
  const bad = ["logos", "flags"].flatMap((d) => readdirSync(`public/${d}`).filter((f) => f.endsWith(".svg")).map((f) => `public/${d}/${f}`)).filter((f) => /<script|<foreignObject|<image|\son\w+=|javascript:|href="(?!#)|url\((?!["']?#)|@import/i.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, []);
});
