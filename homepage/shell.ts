// What every page of the website shares: the head, the footer and where the links go.
import { readFileSync } from "node:fs";
import { each, mark } from "./draw.ts";

export const APP = "https://app.pulsearr.com";
export const HOME = "https://pulsearr.com/";
export const PRIVACY = "/privacy/";
export const TERMS = "/terms/";
/** How to connect an AI app: the address the Claude and ChatGPT directories link to. */
export const MCP = "/mcp/";
/** Not linked from the homepage until it's published (docs/plans.md, Turning it on). */
export const PRICING = "/pricing/";
export const LINKS = [["#features", "Features"], ["#ask", "MCP server"], ["#setup", "Setup"], ["#count", "How we count"], ["#pricing", "Pricing"], ["/blog/", "Blog"]] as const;

// The app's icon, inside the page so it asks for nothing.
const ICON = `data:image/svg+xml,${encodeURIComponent(readFileSync(new URL("../src/app/icon.svg", import.meta.url), "utf8").trim())}`;

/** Everything up to the page's own content. `address` is the page's full address, `css` its styles and `more` anything else its head needs. */
export const head = (p: { title: string; about: string; address: string; css?: string; more?: string }) => `<!doctype html>
<!-- Built from homepage/ by \`npm run homepage\`. Change it there. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${p.title}</title>
<meta name="description" content="${p.about}">
<link rel="canonical" href="${p.address}">
<meta property="og:type" content="website">
<meta property="og:url" content="${p.address}">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.about}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/svg+xml" href="${ICON}">
${p.more ?? ""}${p.css === undefined ? "" : `<style>${p.css}</style>`}
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>`;

/** `home` goes before the homepage's own sections: nothing on the homepage, "/" on every other page. */
export const foot = (home: "" | "/", note: string) => `<footer class="foot"><div class="wrap">
  <a class="brand" href="${home || "#top"}" aria-label="${home ? "PulseARR, to the homepage" : "PulseARR, back to the top"}">${mark(24)}<span>PulseARR</span></a>
  <nav aria-label="Footer">${each([...LINKS.map(([h, t]) => [h.startsWith("#") ? `${home}${h}` : h, t] as const), [`${APP}/demo`, "Live demo"], [`${APP}/`, "Log in"], [PRIVACY, "Privacy"], [TERMS, "Terms"]] as const, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
  <p>${note}</p>
</div></footer>`;
