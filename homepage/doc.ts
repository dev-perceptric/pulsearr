// The shape of the website's legal pages (the privacy policy and the terms): numbered sections, numbered clauses, lettered lists and tables.
//
// Numbers are worked out here, so adding a clause never leaves a wrong one behind. To point at a section or a clause, give it a
// `key` and write [[key]] in the text: it becomes a link that reads "Section 14.1". An unknown key stops the build.
import { each, mark } from "./draw.ts";
import { APP, foot, head, HOME, LINKS } from "./shell.ts";

const LOGO_SIZE = 24;

/** One numbered paragraph. `items` is its (a), (b), (c) list, `table` a table under it, and `after` the text that follows either. */
export type Clause = { key?: string; name: string; text: string; items?: readonly string[]; after?: string; table?: string };
/** `label` replaces the number, as in "Schedule 1"; its clauses are then numbered with `prefix`, as in "S1.1". `body` is for a section without clauses. */
export type Section = { key: string; title: string; label?: string; prefix?: string; clauses?: readonly Clause[]; body?: string };

export const table = (heads: readonly string[], rows: readonly (readonly string[])[]) =>
  `<table class="facts"><thead><tr>${each(heads, (h) => `<th scope="col">${h}</th>`)}</tr></thead><tbody>${each(
    rows,
    (row) => `<tr>${each(row, (cell, i) => (i ? `<td data-label="${heads[i]}">${cell}</td>` : `<th scope="row">${cell}</th>`))}</tr>`,
  )}</tbody></table>`;

type Doc = { name: string; about: string; path: string; effective: string; sections: readonly Section[]; css: string };
type Place = { id: string; text: string };

/** Every section and clause with its number, and where each key leads. */
const number = (sections: readonly Section[]) => {
  const places = new Map<string, Place>();
  const numbered = sections.map((section, i) => {
    const count = sections.slice(0, i + 1).filter((s) => !s.label).length;
    const prefix = section.prefix ?? String(count);
    places.set(section.key, { id: section.key, text: section.label ?? `Section ${prefix}` });
    const clauses = (section.clauses ?? []).map((clause, n) => {
      const no = `${prefix}.${n + 1}`;
      const id = `s${no.toLowerCase().replaceAll(".", "-")}`;
      if (clause.key) places.set(clause.key, { id, text: `Section ${no}` });
      return { ...clause, no, id };
    });
    return { ...section, heading: section.label ? `${section.label}. ${section.title}` : `${prefix}. ${section.title}`, clauses };
  });
  return { places, numbered };
};

const linked = (text: string, places: ReadonlyMap<string, Place>) =>
  text
    .split("[[")
    .map((part, i) => {
      if (!i) return part;
      const [key = "", rest = ""] = part.split("]]");
      const place = places.get(key);
      if (!place) throw new Error(`Nothing on this page has the key "${key}"`);
      return `<a href="#${place.id}">${place.text}</a>${rest}`;
    })
    .join("");

/** Curly quotes in the words, leaving the tags alone. */
const curly = (html: string) =>
  // Matches a tag's end and the words after it, such as `>the "Service"`.
  html.replace(/>[^<]+/g, (words) =>
    words
      // Matches a quote that opens a word, such as the first one in `(the "Service")`.
      .replace(/(^>|[\s(])"/g, "$1“")
      .replaceAll('"', "”")
      .replaceAll("'", "’"),
  );

/** The bar at the top of every page but the homepage. */
export const top = () => `<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="PulseARR, to the homepage">${mark(LOGO_SIZE)}<span>PulseARR</span></a>
    <nav class="links" aria-label="Main">${each(LINKS, ([h, t]) => `<a href="${h.startsWith("#") ? "/" : ""}${h}">${t}</a>`)}</nav>
    <a class="login" href="${APP}/">Log in</a>
    <a class="button" href="/#start">Join the beta</a>
  </div>
</header>`;

export const docPage = (d: Doc) => {
  const { places, numbered } = number(d.sections);
  const clause = (c: Clause & { no: string; id: string }) => `<div class="clause" id="${c.id}">
  <span class="no">${c.no}</span>
  <div>
    <p><strong>${c.name}.</strong> ${c.text}</p>
    ${c.items ? `<ol class="letters">${each(c.items, (item) => `<li>${item}</li>`)}</ol>` : ""}
    ${c.table ?? ""}
    ${c.after ? `<p>${c.after}</p>` : ""}
  </div>
</div>`;
  const body = each(numbered, (s) => `<section aria-labelledby="${s.key}"><h2 id="${s.key}">${s.heading}</h2>${s.body ?? ""}${each(s.clauses, clause)}</section>`);

  return `${head({ title: `${d.name}: PulseARR`, about: d.about, address: `${HOME}${d.path.slice(1)}`, css: d.css })}
${top()}
<main id="main" class="wrap doc">
<div class="doc-head">
  <h1>${d.name}</h1>
  <p>Effective ${d.effective}</p>
  <p>Perceptric LLC, 16192 Coastal Highway, Lewes, Delaware 19958, United States</p>
</div>
<nav class="toc" aria-label="Contents"><ol>${each(numbered, (s) => `<li><a href="#${s.key}">${s.heading}</a></li>`)}</ol></nav>
<article>${curly(linked(body, places))}</article>
</main>
${foot("/", "© 2026 Perceptric LLC. All rights reserved.")}
</body>
</html>
`;
};
