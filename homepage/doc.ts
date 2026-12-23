// The shape of the website's reading pages (the privacy policy and the terms): a short version on top, a list of sections, and the text.
import { each, mark } from "./draw.ts";
import { APP, foot, head, HOME, LINKS } from "./shell.ts";

const LOGO_SIZE = 28;

export type Row = readonly [term: string, text: string];
export type Section = { id: string; title: string; body: string };

export const rows = (list: readonly Row[]) => `<dl class="pairs">${each(list, ([term, text]) => `<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl>`;
export const bullets = (list: readonly string[]) => `<ul>${each(list, (text) => `<li>${text}</li>`)}</ul>`;

type Doc = { name: string; about: string; path: string; lead: string; updated: string; short: string; sections: readonly Section[]; css: string };

export const docPage = (d: Doc) => `${head({ title: `${d.name}: PulseARR`, about: d.about, address: `${HOME}${d.path.slice(1)}`, css: d.css })}
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="PulseARR, to the homepage">${mark(LOGO_SIZE)}<span>PulseARR</span></a>
    <nav class="links" aria-label="Main">${each(LINKS, ([h, t]) => `<a href="/${h}">${t}</a>`)}</nav>
    <a class="login" href="${APP}/">Log in</a>
    <a class="button" href="/#start">Join the beta</a>
  </div>
</header>
<main id="main" class="wrap doc">
<div class="doc-head">
  <h1>${d.name}</h1>
  <p class="lead">${d.lead}</p>
  <p class="muted">Last updated ${d.updated}</p>
  <section class="short" aria-labelledby="short">
    <h2 id="short">The short version</h2>
    ${d.short}
  </section>
</div>
<nav class="toc" aria-label="On this page"><ol>${each(d.sections, (s) => `<li><a href="#${s.id}">${s.title}</a></li>`)}</ol></nav>
<article>
${each(d.sections, (s) => `<section aria-labelledby="${s.id}"><h2 id="${s.id}">${s.title}</h2>${s.body}</section>`)}
</article>
</main>
${foot("/", "© 2026 Perceptric LLC. PulseARR is made by Perceptric.")}
</body>
</html>
`;
