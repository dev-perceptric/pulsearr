// The blog is built from homepage/blog/ into site/blog/. These check that the saved files are the built ones, that nothing about an
// article shows before its time, and that every picture and link is there.
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { COVERS } from "../homepage/blog/plan.ts";
import { posts } from "../homepage/blog/posts.ts";
import { render } from "../homepage/blog/render.ts";
import { blog } from "../scripts/homepage.mjs";
import { between, read } from "./doc.ts";

const all = posts();
const out = (p: { publish: string }) => Date.parse(p.publish) / 1000;
const page = (slug: string) => read(`site/blog/${slug}/index.html`);
const LONGEST_ABOUT = 170;
const MIN = 60;

/** What someone sees at `now`, worked out the way the server's template does it. The gates never nest. */
const at = (html: string, now: number) =>
  // Matches one gate: its time, what shows from then on, and what shows before.
  html.replace(/\{\{if ge \$now (\d+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{end\}\}/g, (_, from: string, after: string, before = "") => (now >= Number(from) ? after : before));

test("the saved blog is the built blog (run npm run homepage after a change)", async () => {
  const built: Record<string, string> = await blog();
  assert.deepEqual(Object.entries(built).filter(([file, text]) => !existsSync(`site/${file}`) || read(`site/${file}`) !== text).map(([file]) => file), []);
  const folders = readdirSync("site/blog", { withFileTypes: true }).filter((f) => f.isDirectory() && !["covers", "images"].includes(f.name)).map((f) => f.name);
  assert.deepEqual(folders.sort(), all.map((p) => p.slug).sort());
});

test("nothing shows an article, or links to it, before its time", () => {
  for (const post of all) {
    const early = out(post) - 1;
    assert.ok(page(post.slug).startsWith(`{{$now := (now).Unix}}{{if lt $now ${out(post)}}}{{httpError 404}}{{end}}`), post.slug);
    for (const file of ["site/blog/index.html", "site/blog/feed.xml", "site/blog/sitemap.xml"]) {
      assert.ok(!at(read(file), early).includes(`/blog/${post.slug}/`), `${file} shows ${post.slug} early`);
      assert.ok(at(read(file), out(post)).includes(`/blog/${post.slug}/`), `${file} never shows ${post.slug}`);
    }
    // Everything it links to is out at the moment it is.
    const links = between(at(page(post.slug), out(post)), 'href="/blog/', '"').filter((link) => link.endsWith("/")).map((link) => link.slice(0, -1));
    assert.deepEqual(links.filter((slug) => out(all.find((p) => p.slug === slug) ?? { publish: "" }) > out(post) || !all.some((p) => p.slug === slug)), [], post.slug);
  }
});

test("two to four articles every day from January 1, at least an hour apart", () => {
  const day = (p: { publish: string }) => p.publish.slice(0, 10);
  const days = [...Map.groupBy(all.filter((p) => day(p) >= "2027-01-01"), day)];
  assert.deepEqual(days.filter(([, list]) => list.length < 2 || list.length > 4).map(([d]) => d), []);
  // No day is left out.
  days.slice(1).forEach(([d], i) => assert.equal(Date.parse(d) - Date.parse(days[i]![0]), 24 * MIN * MIN * 1000, `nothing goes out the day before ${d}`));
  all.slice(1).forEach((p, i) => assert.ok(out(p) - out(all[i]!) >= MIN * MIN, `${p.slug} follows too soon`));
});

test("every article has its cover, its pictures and one title", () => {
  for (const post of all) {
    const html = page(post.slug);
    assert.ok(COVERS[post.slug], `${post.slug} has no cover in plan.ts`);
    const pictures = [...new Set(between(html, ' src="/blog/', '"'))];
    assert.deepEqual(pictures.filter((file) => !existsSync(`site/blog/${file}`)), []);
    const ids = between(html, ' id="', '"');
    assert.equal(new Set(ids).size, ids.length, `${post.slug} repeats an id`);
    assert.equal(between(html, "<h1", ">").length, 1);
    assert.ok(post.description.length <= LONGEST_ABOUT, `${post.slug}: ${post.description.length} characters`);
  }
});

test("code keeps its straight quotes, and braces the server would fill in are written out", () => {
  const { html } = render("He's `it's {{ad.name}}` and \"so\" it's\n\n```js\nconst a = 'b', c = \"{{D}}\";\n```\n", () => "");
  const code = [...html.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)].map((m) => m[1]!);
  assert.equal(code.length, 2);
  for (const c of code) assert.ok(!/[“”’]/.test(c) && !c.includes("{{"), c);
  assert.match(html, /He’s .* and “so” it’s/);
});
