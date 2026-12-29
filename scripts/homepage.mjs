// Builds the website from homepage/: site/index.html and the pricing, privacy, terms and MCP pages, each one file with its styles, script,
// drawings and font inside, so a page asks no other server for anything. `npm run homepage` writes them;
// tests/homepage.test.ts, tests/pricing.test.ts, tests/privacy.test.ts, tests/terms.test.ts and tests/mcp-page.test.ts check that the saved files are the built ones.
import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const part = (css, from, to) => {
  const i = css.indexOf(from);
  const j = css.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error(`Can't find ${from} in globals.css`);
  return css.slice(i, j);
};

const banner = "/* Drawings: Hairline by Lucas Marques, MIT (github.com/lucasmarkes/hairline). Icons: Lucide, ISC. Font: Inter, OFL. */";
/** The font (inside, or at the address `font`), the app's colors and the website's styles, then `more`, made small. */
const styles = async (...more) => stylesWith(`data:font/woff2;base64,${readFileSync(at("homepage/inter-latin.woff2")).toString("base64")}`, ...more);
const stylesWith = async (font, ...more) => {
  const app = read("src/app/globals.css");
  const css = [
    `@font-face{font-family:Inter;font-weight:100 900;font-display:swap;src:url(${font}) format("woff2")}`,
    part(app, ":root {", "@theme inline"),
    part(app, ".la { display", "/* A value that changed"),
    read("homepage/style.css"),
    ...more,
  ].join("\n");
  return (await transform(css, { loader: "css", minify: true, target: ["chrome111", "safari16.4", "firefox115"] })).code.trim();
};
const tidy = (html) => html.replace(/>\s*\n\s*</g, "><").replace(/\n\s+/g, "\n");

const script = async (path) => {
  const js = await build({ entryPoints: [fileURLToPath(at(path))], bundle: true, minify: true, format: "iife", target: "es2022", write: false, legalComments: "none", logLevel: "error" });
  return `${banner}\n${js.outputFiles[0].text.trim().replaceAll("</script", "<\\/script")}`;
};

export async function homepage() {
  const { page } = await import("../homepage/page.ts");
  const { logoCss } = await import("../homepage/draw.ts");
  return tidy(page({ css: await styles(logoCss(page({ css: "", js: "" }))), js: await script("homepage/main.ts") }));
}

export async function pricing() {
  const { pricingPage } = await import("../homepage/pricing.ts");
  const { logoCss } = await import("../homepage/draw.ts");
  return tidy(pricingPage({ css: await styles(read("homepage/pricing.css"), logoCss(pricingPage({ css: "", js: "" }))), js: await script("homepage/pricing-main.ts") }));
}

// The privacy policy and the terms are words and styles, with no script at all.
export async function privacy() {
  const { privacyPage } = await import("../homepage/privacy.ts");
  return tidy(privacyPage({ css: await styles(read("homepage/doc.css")) }));
}

export async function terms() {
  const { termsPage } = await import("../homepage/terms.ts");
  return tidy(termsPage({ css: await styles(read("homepage/doc.css")) }));
}

export async function mcp() {
  const { mcpPage } = await import("../homepage/mcp.ts");
  return tidy(mcpPage({ css: await styles(read("homepage/doc.css"), read("homepage/mcp.css")) }));
}

/** The blog's files, by their path in site/. Its pages share one stylesheet and one font file, so the second page someone opens is light. */
export async function blog() {
  const { blogFiles } = await import("../homepage/blog/pages.ts");
  const css = await stylesWith("/blog/inter.woff2", read("homepage/blog/blog.css"));
  const pages = blogFiles({ css: `/blog/blog.css?v=${createHash("sha256").update(css).digest("hex").slice(0, 8)}` });
  return { "blog/blog.css": css, ...Object.fromEntries(Object.entries(pages).map(([file, text]) => [file, tidyBlog(text)])) };
}
// Code blocks keep their line breaks and spaces.
const tidyBlog = (html) => html.split(/(<pre>[\s\S]*?<\/pre>)/).map((piece, i) => (i % 2 ? piece : tidy(piece))).join("");

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [file, html] of [["site/index.html", await homepage()], ["site/pricing/index.html", await pricing()], ["site/privacy/index.html", await privacy()], ["site/terms/index.html", await terms()], ["site/mcp/index.html", await mcp()], ...Object.entries(await blog()).map(([file, text]) => [`site/${file}`, text])]) {
    mkdirSync(new URL(".", at(file)), { recursive: true });
    writeFileSync(at(file), html);
    console.log(`${file} ${Math.round(html.length / 1024)} KB`);
  }
  copyFileSync(at("homepage/inter-latin.woff2"), at("site/blog/inter.woff2"));
}
