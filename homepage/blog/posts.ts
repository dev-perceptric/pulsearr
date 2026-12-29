// The blog's articles: homepage/blog/posts/<slug>.md, with their title, description and the minute they go out at the top.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const here = (path: string) => new URL(path, import.meta.url);
export type Post = { slug: string; title: string; description: string; publish: string; body: string };

/** One article. Its date is a full time with its zone, such as 2027-01-11T08:40:00-05:00. */
export function read(slug: string): Post {
  const [, top = "", body = ""] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(here(`posts/${slug}.md`), "utf8")) ?? [];
  const facts = Object.fromEntries(top.split("\n").map((line) => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)]));
  return { slug, title: facts.title ?? "", description: facts.description ?? "", publish: facts.publish ?? "", body };
}
/** Every article, the first to go out first. */
export const posts = () => readdirSync(here("posts")).filter((f) => f.endsWith(".md")).map((f) => read(f.slice(0, -3))).sort((a, b) => Date.parse(a.publish) - Date.parse(b.publish));

const MOST = 6;
/** The logos on an article's cover: ours first when we're on the list, then the first tools that have one. */
export function logosOf(slug: string): string[] {
  const tools = [...read(slug).body.matchAll(/\]\(images\/([\w-]+)\.webp\)/g)].map((m) => m[1]!);
  const logo = (tool: string): string | undefined => {
    const path = ["svg", "png"].map((end) => `homepage/blog/logos/${tool}.${end}`).find((file) => existsSync(here(`../../${file}`)));
    // A second picture of a tool is named after it, such as posthog-replay.
    return path ?? (tool.includes("-") ? logo(tool.slice(0, tool.lastIndexOf("-"))) : undefined);
  };
  const file = (tool: string) => (tool.startsWith("pulsearr-") ? "src/app/icon.svg" : logo(tool));
  const found = [...new Set(tools.map(file).filter((path) => path !== undefined))];
  return found.toSorted((a, b) => Number(b === "src/app/icon.svg") - Number(a === "src/app/icon.svg")).slice(0, MOST);
}
