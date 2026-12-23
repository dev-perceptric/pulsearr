// What every page of the website shares: the head, the footer and where the links go.
import { each, mark } from "./draw.ts";

export const APP = "https://app.pulsearr.com";
export const HOME = "https://pulsearr.com/";
export const PRIVACY = "/privacy/";
export const TERMS = "/terms/";
export const LINKS = [["#features", "Features"], ["#setup", "Setup"], ["#count", "How we count"], ["#pricing", "Pricing"]] as const;

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%230943b0'/%3E%3Cpath d='M4 15.5H8.7L11.3 5.5l2.3 8 1.8-2.7H20' fill='none' stroke='%23fff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

/** Everything up to the page's own content. `address` is the page's full address. */
export const head = (p: { title: string; about: string; address: string; css: string }) => `<!doctype html>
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
<style>${p.css}</style>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>`;

/** `home` goes before the homepage's own links: nothing on the homepage, "/" on every other page. */
export const foot = (home: "" | "/", note: string) => `<footer class="foot"><div class="wrap">
  <a class="brand" href="${home || "#top"}" aria-label="${home ? "PulseARR, to the homepage" : "PulseARR, back to the top"}">${mark(24)}<span>PulseARR</span></a>
  <nav aria-label="Footer">${each([...LINKS.map(([h, t]) => [`${home}${h}`, t] as const), [`${APP}/demo`, "Live demo"], [`${APP}/`, "Log in"], [PRIVACY, "Privacy"], [TERMS, "Terms"]] as const, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
  <p>${note}</p>
</div></footer>`;
