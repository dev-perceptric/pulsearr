// Draws the blog's covers (homepage/blog/covers.ts) into site/blog/covers/<slug>.png, 1600 by 900.
// Needs Playwright with Chromium on the computer: `npm run covers`, or `npm run covers -- <slug> <slug>` for some of them.
import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { COVERS } from "../homepage/blog/plan.ts";
import { logosOf } from "../homepage/blog/posts.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const asked = process.argv.slice(2);
const slugs = Object.keys(COVERS).filter((slug) => (asked.length ? asked.includes(slug) : existsSync(at(`homepage/blog/posts/${slug}.md`))));
const app = readFileSync(at("src/app/globals.css"), "utf8");
const colors = app.slice(app.indexOf(":root {"), app.indexOf("@theme inline"));
const site = readFileSync(at("homepage/style.css"), "utf8");
const faces = site.slice(site.indexOf(".c-blue"), site.indexOf(".initials")).replaceAll(":is(.face, .la) ", "");
const font = readFileSync(at("homepage/inter-latin.woff2")).toString("base64");
const css = `@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font})}${colors}${faces}
body{margin:0;width:1600px;height:900px;overflow:hidden;position:relative;background:var(--ground)}
body>svg{position:absolute;inset:0}
.ice{--ground:#e9f0fd;--floor:#dce7fb;--plate:#fff;--edge:#0943b0;--mid:#7d9fe0;--tile:#fff;--pin:#fff;--hot:#0943b0;--hot-top:#1d5bd0;--hot-edge:#07358c;--hot-ink:#fff;--lo:#c3d3f3}
.blue{--ground:#0943b0;--floor:#154eba;--plate:#0f4dc0;--edge:#fff;--mid:#9dbaf0;--tile:#fff;--pin:#fff;--hot:#fff;--hot-top:#fff;--hot-edge:#07358c;--hot-ink:#0943b0;--lo:#4f80dc}
.navy{--ground:#0b1533;--floor:#142148;--plate:#14234f;--edge:#dbe6fc;--mid:#6b93e4;--tile:#fff;--pin:#fff;--hot:#2f6fe8;--hot-top:#4a86f5;--hot-edge:#dbe6fc;--hot-ink:#fff;--lo:#33477f}
.hairline{position:absolute;left:0;top:0;width:800px;transform-origin:0 0;--hairline-plate:var(--plate);--hairline-hi:var(--edge);--hairline-edge:var(--edge);--hairline-mid:var(--mid);--hairline-lo:var(--lo);--hairline-stroke:2.6}`;
const type = (file) => (file.endsWith(".svg") ? "image/svg+xml" : "image/png");
const picture = (file) => `data:${type(file)};base64,${readFileSync(at(file)).toString("base64")}`;

const js = (await build({ entryPoints: [at("homepage/blog/covers.ts")], bundle: true, format: "iife", write: false, logLevel: "error" })).outputFiles[0].text;
mkdirSync(at("site/blog/covers"), { recursive: true });
const browser = await chromium.launch();
const AT_ONCE = 3;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let slug = slugs.shift(); slug; slug = slugs.shift()) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.on("pageerror", (e) => console.error(slug, e.message));
    await page.setContent(`<style>${css}</style>`);
    await page.addScriptTag({ content: js });
    await page.evaluate(([cover, logos, n]) => window.draw(cover, logos, n), [COVERS[slug], logosOf(slug).map(picture), Object.keys(COVERS).indexOf(slug)]);
    await page.waitForTimeout(150);
    await sharp(await page.screenshot()).png({ palette: true, colours: 128, effort: 8 }).toFile(at(`site/blog/covers/${slug}.png`));
    await page.close();
  }
}));
await browser.close();
