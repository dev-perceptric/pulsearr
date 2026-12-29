// Turns an article's Markdown into the page's own markup: contents, tables that scroll, pictures with captions and charts.
import { Marked, type Tokens } from "marked";
import { esc } from "../draw.ts";
import { chart } from "./charts.ts";

const WORDS_A_MINUTE = 230;
export type Rendered = { html: string; contents: { id: string; title: string }[]; minutes: number };

/** Curly quotes in the words, leaving the tags alone. */
// Matches a tag's end and the words after it, such as `>the "best" one`.
const curly = (html: string) => html.replace(/>[^<]+/g, (words) => words.replaceAll("&#39;", "’").replaceAll("'", "’").replace(/(^>|[\s(“])&quot;/g, "$1“").replaceAll("&quot;", "”"));
const idOf = (title: string) => title.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");

/** `sister` makes a link to another article, which may not be out yet. */
export function render(markdown: string, sister: (slug: string, words: string) => string): Rendered {
  const contents: Rendered["contents"] = [];
  const used = new Map<string, number>();
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const words = this.parser.parseInline(tokens);
        const base = idOf(words.replace(/<[^>]+>|&#?\w+;/g, ""));
        const seen = used.get(base) ?? 0;
        used.set(base, seen + 1);
        const id = seen ? `${base}-${seen + 1}` : base;
        if (depth === 2) contents.push({ id, title: curly(`>${words}`).slice(1) });
        return `<h${depth} id="${id}">${words}</h${depth}>\n`;
      },
      link({ href, tokens }: Tokens.Link) {
        const words = this.parser.parseInline(tokens);
        return href.startsWith("#") ? sister(href.slice(1), words) : `<a href="${esc(href)}">${words}</a>`;
      },
      paragraph({ tokens, text }: Tokens.Paragraph) {
        const [only] = tokens;
        if (tokens.length === 1 && only?.type === "image") {
          const { href, text: caption } = only as Tokens.Image;
          return `<figure class="shot"><img src="/blog/${esc(href)}" alt="${esc(caption)}" width="1600" height="1000" loading="lazy" decoding="async"><figcaption>${esc(caption)}</figcaption></figure>\n`;
        }
        const drawing = /^\{\{chart:(\w+)\}\}$/.exec(text);
        if (drawing) return chart(drawing[1]!);
        if (text.startsWith("**Best for:**")) return `<div class="glance">${text.split("\n").map((row) => `<p>${this.parser.parseInline(marked.Lexer.lexInline(row))}</p>`).join("")}</div>\n`;
        return `<p>${this.parser.parseInline(tokens)}</p>\n`;
      },
      table(token: Tokens.Table) {
        const cells = (row: Tokens.TableCell[], one: (words: string, i: number) => string) => row.map((c, i) => one(this.parser.parseInline(c.tokens), i)).join("");
        return `<div class="wide" tabindex="0" role="group" aria-label="Table"><table><thead><tr>${cells(token.header, (w) => `<th scope="col">${w}</th>`)}</tr></thead><tbody>${token.rows.map((row) => `<tr>${cells(row, (w, i) => (i ? `<td>${w}</td>` : `<th scope="row">${w}</th>`))}</tr>`).join("")}</tbody></table></div>\n`;
      },
    },
  });
  const html = curly(marked.parse(markdown, { async: false }));
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return { html, contents, minutes: Math.round(words / WORDS_A_MINUTE) };
}
