// Builds site/index.html from homepage/: one file with its styles, script, drawings and font inside, so the page asks no other
// server for anything. `npm run homepage` writes it; tests/homepage.test.ts checks that the saved file is the built one.
import { build, transform } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const part = (css, from, to) => {
  const i = css.indexOf(from);
  const j = css.indexOf(to, i);
  if (i < 0 || j < 0) throw new Error(`Can't find ${from} in globals.css`);
  return css.slice(i, j);
};

export async function homepage() {
  const { page } = await import("../homepage/page.ts");
  const { logoCss } = await import("../homepage/draw.ts");
  const app = read("src/app/globals.css");
  const font = readFileSync(at("homepage/inter-latin.woff2")).toString("base64");
  page({ css: "", js: "" }); // Once for the list of logos it uses.
  const css = [
    `@font-face{font-family:Inter;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`,
    part(app, ":root {", "@theme inline"),
    part(app, ".la { display", "/* A value that changed"),
    read("homepage/style.css"),
    logoCss(),
  ].join("\n");
  const js = await build({ entryPoints: [fileURLToPath(at("homepage/main.ts"))], bundle: true, minify: true, format: "iife", target: "es2022", write: false, legalComments: "none", logLevel: "error" });
  const small = await transform(css, { loader: "css", minify: true, target: ["chrome111", "safari16.4", "firefox115"] });
  const banner = "/* Drawings: Hairline by Lucas Marques, MIT (github.com/lucasmarkes/hairline). Icons: Lucide, ISC. Font: Inter, OFL. */";
  return page({ css: small.code.trim(), js: `${banner}\n${js.outputFiles[0].text.trim().replaceAll("</script", "<\\/script")}` }).replace(/>\s*\n\s*</g, "><").replace(/\n\s+/g, "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = await homepage();
  writeFileSync(at("site/index.html"), html);
  console.log(`site/index.html ${Math.round(html.length / 1024)} KB`);
}
