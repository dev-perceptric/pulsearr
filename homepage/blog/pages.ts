// The blog (pulsearr.com/blog/). `npm run homepage` turns homepage/blog/posts/ into site/blog/: the list, one page per article, a feed
// and a sitemap.
//
// Articles come out by themselves. Every page is a Caddy template (site/Caddyfile) that reads the clock on each visit, so an
// article answers 404 until its `publish` time, and it isn't on the list, in the feed or linked from another article before then.
// To move one, change its `publish` and run the build again.
import { each, esc, icon, mark } from "../draw.ts";
import { top } from "../doc.ts";
import { APP, foot, head, HOME } from "../shell.ts";
import { render, type Rendered } from "./render.ts";
import { posts, type Post } from "./posts.ts";

export const BLOG = "/blog/";
const TITLE = "The PulseARR blog";
const ABOUT = "Friendly guides to analytics, attribution and growing a SaaS product, with real prices and honest downsides.";
const RELATED = 3;
const EAGER = 1;

const unix = (post: Post) => Date.parse(post.publish) / 1000;
const day = (post: Post) => new Date(post.publish).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
const link = (slug: string) => `${BLOG}${slug}/`;
const CLOCK = "{{$now := (now).Unix}}";
/** Shows `html` once the article is out, and `before` until then. */
const once = (post: Post, html: string, before = "") => `{{if ge $now ${unix(post)}}}${html}${before ? `{{else}}${before}` : ""}{{end}}`;

type Files = { css: string };
const start = (p: { title: string; about: string; path: string; more?: string }, files: Files) => head({ title: p.title, about: esc(p.about), address: `${HOME}${p.path.slice(1)}`, more: `<link rel="preload" as="font" type="font/woff2" href="/blog/inter.woff2" crossorigin><link rel="stylesheet" href="${files.css}"><link rel="alternate" type="application/rss+xml" title="${TITLE}" href="/blog/feed.xml">${p.more ?? ""}` });
const END = `${foot("/", "© 2026 Perceptric LLC. All rights reserved.")}\n</body>\n</html>\n`;

const card = (post: Post, minutes: number, eager = false) => `<li><a class="post" href="${link(post.slug)}">
  <img src="/blog/covers/${post.slug}.png" alt="" width="1600" height="900"${eager ? "" : ' loading="lazy"'} decoding="async">
  <div><h2>${esc(post.title)}</h2><p>${esc(post.description)}</p><span><time datetime="${post.publish}">${day(post)}</time> · ${minutes} min read</span></div>
</a></li>`;

const band = `<aside class="try"><div><h2>See which channels bring in paying customers</h2><p>PulseARR shows the new revenue behind your website traffic. You can look around the live demo without an account.</p></div>
<div><a class="button light" href="${APP}/demo">Open the live demo</a><a class="more" href="/#start">Join the beta ${icon("arrow-right", 18)}</a></div></aside>`;

/** The structured data search engines read. */
const facts = (post: Post) => JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: post.title,
  description: post.description,
  image: `${HOME}blog/covers/${post.slug}.png`,
  datePublished: post.publish,
  mainEntityOfPage: `${HOME}${link(post.slug).slice(1)}`,
  author: { "@type": "Organization", name: "PulseARR", url: HOME },
  publisher: { "@type": "Organization", name: "PulseARR", url: HOME },
}).replaceAll("<", "\\u003c");

function article(post: Post, made: Rendered, before: readonly [Post, Rendered][], files: Files) {
  const cover = `${HOME}blog/covers/${post.slug}.png`;
  const linked = ([p]: readonly [Post, Rendered]) => Number(post.body.includes(`](#${p.slug})`));
  // Articles that are already out when this one arrives, the ones it links to first and then the newest.
  const related = before.toReversed().toSorted((a, b) => linked(b) - linked(a)).slice(0, RELATED);
  return `${CLOCK}{{if lt $now ${unix(post)}}}{{httpError 404}}{{end}}${start({ title: post.title, about: post.description, path: link(post.slug), more: `<meta property="og:image" content="${cover}"><meta property="og:image:width" content="1600"><meta property="og:image:height" content="900"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${facts(post)}</script>` }, files)}
${top()}
<main id="main" class="wrap read">
<header>
  <a class="back" href="${BLOG}">Blog</a>
  <h1>${esc(post.title)}</h1>
  <p class="about">${esc(post.description)}</p>
  <p class="by">${mark(18)}<span>The PulseARR team · <time datetime="${post.publish}">${day(post)}</time> · ${made.minutes} min read</span></p>
  <img class="cover" src="/blog/covers/${post.slug}.png" alt="" width="1600" height="900" fetchpriority="high">
</header>
<div class="side"><nav class="toc" aria-label="On this page"><b>On this page</b><ol>${each(made.contents, (c) => `<li><a href="#${c.id}">${c.title}</a></li>`)}</ol></nav></div>
<article>${made.html}</article>
${band}
${related.length ? `<section class="next" aria-labelledby="next"><h2 id="next">Keep reading</h2><ul class="posts">${each(related, ([p, r]) => card(p, r.minutes))}</ul></section>` : ""}
</main>
${END}`.replace(/(<p class="about">|<h1>)([^<]*)/g, (_, tag: string, words: string) => tag + words.replaceAll("'", "’"));
}

/** Every file of the blog, by its path in site/. */
export function blogFiles(files: Files): Record<string, string> {
  const all = posts();
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const made = all.map((post): [Post, Rendered] => {
    if (post.body.replace(/\{\{chart:\w+\}\}|```[\s\S]*?```|`[^`\n]+`/g, "").includes("{{")) throw new Error(`${post.slug} has {{ in its text, which the server would run`);
    if (!Number.isFinite(unix(post)) || !post.title || !post.description) throw new Error(`${post.slug} needs a title, a description and a publish time`);
    return [post, render(post.body, (slug, words) => {
      const other = bySlug.get(slug);
      if (!other) throw new Error(`${post.slug} links to ${slug}, which isn't an article`);
      return unix(other) <= unix(post) ? `<a href="${link(slug)}">${words}</a>` : once(other, `<a href="${link(slug)}">${words}</a>`, words);
    })];
  });
  const newest = made.toReversed();
  const list = `${CLOCK}${start({ title: "Blog: PulseARR", about: ABOUT, path: BLOG }, files)}
${top()}
<main id="main" class="wrap blog">
<header><h1>Guides to analytics and growing a SaaS</h1><p>Plain answers about analytics, attribution and revenue. We share real prices, and we say what each tool is missing.</p></header>
${all[0] ? once(all[0], "", `<p class="first">The first guides arrive on ${day(all[0])}. We hope you'll come back for them.</p>`.replace("'", "’")) : ""}
<ul class="posts">${newest.map(([p, r], i) => once(p, card(p, r.minutes, i < EAGER))).join("")}</ul>
${band}
</main>
${END}`;
  const item = (p: Post) => `<item><title>${esc(p.title)}</title><link>${HOME}${link(p.slug).slice(1)}</link><guid>${HOME}${link(p.slug).slice(1)}</guid><pubDate>${new Date(p.publish).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`;
  return {
    "blog/index.html": list,
    ...Object.fromEntries(made.map(([post, r], i) => [`blog/${post.slug}/index.html`, article(post, r, made.slice(0, i), files)])),
    "blog/feed.xml": `${CLOCK}<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${TITLE}</title><link>${HOME}blog/</link><description>${ABOUT}</description><language>en-us</language>${newest.map(([p]) => once(p, item(p))).join("")}</channel></rss>\n`,
    "blog/sitemap.xml": `${CLOCK}<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.map((p) => once(p, `<url><loc>${HOME}${link(p.slug).slice(1)}</loc></url>`)).join("")}</urlset>\n`,
  };
}
