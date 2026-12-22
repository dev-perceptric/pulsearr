import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { ADJECTIVES, aliasOf, ANIMALS, COATS, FACES } from "../src/components/critters.ts";
import { isAnonymous, visitorName } from "../src/components/visitorState.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("a visitor's made-up name and face come from their id and never change", () => {
  const id = "3f9a1c02-5b7e-4d21-9c44-0a1b2c3d4e5f";
  assert.deepEqual(aliasOf(id), aliasOf(id.toUpperCase()));
  const a = aliasOf(id);
  assert.ok((ADJECTIVES as readonly string[]).includes(a.name.split(" ")[0]!) && a.name.endsWith(` ${a.animal}`));
  assert.ok(aliasOf("").name && aliasOf("not an id").name, "an odd id still gets one");
});

test("the words, animals and colors all come up about equally often", () => {
  const seen = { word: new Map<string, number>(), animal: new Map<string, number>(), coat: new Map<string, number>(), name: new Set<string>() };
  const n = 40_000;
  for (let i = 0; i < n; i++) {
    const a = aliasOf(randomUUID());
    for (const [k, v] of [["word", a.name.split(" ")[0]!], ["animal", a.animal], ["coat", a.coat]] as const) seen[k].set(v, (seen[k].get(v) ?? 0) + 1);
    seen.name.add(a.name);
  }
  for (const [k, all] of [["word", ADJECTIVES.length], ["animal", ANIMALS.length], ["coat", COATS.length]] as const) {
    assert.equal(seen[k].size, all, `every ${k} is used`);
    for (const c of seen[k].values()) assert.ok(c > (n / all) * 0.6 && c < (n / all) * 1.4, `${k} is even: ${c} of ${n / all}`);
  }
  assert.equal(seen.name.size, ADJECTIVES.length * ANIMALS.length);
});

test("each word is there once, and none is a color, since the face has its own", () => {
  assert.equal(new Set(ADJECTIVES).size, ADJECTIVES.length);
  for (const w of ADJECTIVES) assert.match(w, /^[A-Z][a-z]{2,9}$/);
  const colors = "Amber Azure Black Blue Brown Copper Coral Crimson Emerald Golden Gray Green Indigo Jade Lavender Lemon Lilac Mint Orange Peach Pink Purple Red Rosy Ruby Sapphire Scarlet Silver Teal Violet White Yellow".split(" ");
  assert.deepEqual(ADJECTIVES.filter((w) => colors.includes(w)), []);
});

test("the database has the same words in the same order", () => {
  const sql = read("supabase/migrations/015_visitor_names.sql");
  const lists = [...sql.matchAll(/array\[([^\]]+)\]/g)].map((m) => [...m[1]!.matchAll(/'(\w+)'/g)].map((w) => w[1]));
  assert.deepEqual(lists, [[...ADJECTIVES], [...ANIMALS]]);
});

test("every animal has a face with two eyes, and every color is in the design tokens", () => {
  const css = read("src/app/globals.css");
  for (const c of COATS) assert.ok(css.includes(`--coat-${c}:`) && css.includes(`--fur-${c}:`), c);
  for (const a of ANIMALS) {
    assert.ok(FACES[a].filter((s) => s.fill === "ink" && s.tag === "circle").length >= 2, a);
    assert.doesNotMatch(JSON.stringify(FACES[a]), /NaN|undefined/, a);
  }
});

test("a made-up name is only for someone nobody has named", () => {
  const id = randomUUID();
  assert.equal(visitorName({ id, name: "Ann" }), "Ann");
  assert.equal(visitorName({ id, name: null, email: "ann@x.co" }), "ann@x.co");
  assert.equal(visitorName({ id, user_id: "u1" }), "u1");
  assert.equal(visitorName({ id, name: "", email: null }), aliasOf(id).name);
  assert.equal(isAnonymous({ id, name: "", email: null }), true);
  assert.equal(isAnonymous({ id, email: "ann@x.co" }), false);
});
