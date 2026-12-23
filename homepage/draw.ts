// Small pieces of markup the page is built from (page.ts). They run when the page is built, never in the browser.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { MARK } from "../src/components/mark.ts";
import { aliasOf, FACES, type Shape } from "../src/components/critters.ts";

export const money = (n: number) => `$${n.toLocaleString("en-US")}`;
export const count = (n: number) => n.toLocaleString("en-US");
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const each = <T>(all: readonly T[], one: (item: T, i: number) => string) => all.map(one).join("");

const load = createRequire(import.meta.url);
const icons = new Map<string, string>();
/** A Lucide icon, the same set as the app's. */
export function icon(name: string, size = 20): string {
  if (!icons.has(name)) {
    // Asked for by path, because the package only offers its icons as React components.
    const { __iconData: data } = load(fileURLToPath(new URL(`../node_modules/lucide-react/dist/esm/icons/${name}.mjs`, import.meta.url))) as { __iconData?: { node: [string, Record<string, string>][] } };
    if (!data) throw new Error(`The icon ${name} has another file name in this version of Lucide`);
    icons.set(name, data.node.map(([tag, at]) => `<${tag} ${Object.entries(at).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join(""));
  }
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${icons.get(name)}</svg>`;
}

/** A company's logo: a class with the file inside the stylesheet once, however often the page shows it. */
export const logo = (name: string) => `<i class="logo l-${name}" aria-hidden="true"></i>`;
export const flag = (code: string) => logo(`flag-${code.toLowerCase()}`);
/** The logos a finished page shows. */
export const logoCss = (html: string) =>
  // Matches a logo's class, such as `logo l-chatgpt`.
  [...new Set([...html.matchAll(/class="logo l-([\w-]+)"/g)].map((m) => m[1]!))].sort().map((n) => {
    const file = n.startsWith("flag-") ? `../public/flags/${n.slice(5)}.svg` : `../public/logos/${n}.svg`;
    const svg = readFileSync(new URL(file, import.meta.url), "utf8").replace(/<\?xml[^>]*>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>/g, "").replace(/\s+/g, " ").trim();
    return `.l-${n}{background-image:url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")}`;
  }).join("");

const FILL: Record<Shape["fill"], string> = { fur: "f", back: "b", white: "w", ink: "k", none: "n" };
/** The face an id gives, as in the app. */
export function face(id: string, size: number): string {
  const { animal, coat } = aliasOf(id);
  return `<svg class="face c-${coat}" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${FACES[animal]
    .map((s) => `<${s.tag} class="${FILL[s.fill]}${s.line ? " o" : ""}" ${Object.entries(s.at).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`)
    .join("")}</svg>`;
}
export const alias = (id: string) => aliasOf(id).name;
export const initials = (name: string, size = 32) => `<span class="initials" style="width:${size}px;height:${size}px" aria-hidden="true">${name.split(" ").map((w) => w[0]).join("")}</span>`;
/** The logo's mark, by its height, as in the app (src/components/Logo.tsx). */
export const mark = (size: number) => `<svg class="mark" width="${(size * MARK.width) / MARK.height}" height="${size}" viewBox="0 0 ${MARK.width} ${MARK.height}" aria-hidden="true"><path d="${MARK.d}"/></svg>`;
