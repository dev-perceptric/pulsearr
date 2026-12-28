// The PulseARR logo, drawn from numbers. `npm run logo` writes every file that shows it: src/components/mark.ts (what the app and the
// website draw), the icons in src/app and the files in public/brand. tests/logo.test.ts checks that the saved files are the built ones.
//
// The mark is a P. Its bowl is a pulse: beats that start from one point and grow, each one cutting a gap out of the next, the way a
// nearer plate covers a farther one in Hairline's drawings (github.com/lucasmarkes/hairline).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WORD } from "./logo-word.mjs";

// Everything sits on a grid of 24, so at 24px the stem and the gaps are whole pixels. `beats` is each beat's height along the stem, from
// the first to the last, and they all stand on the same foot.
const HEIGHT = 24;
const FULL = { stem: 4, gap: 2, beats: [6, 13, 21], corner: 0.36 };
// For 16 to 20px, where three beats would run together.
const SMALL = { stem: 6, gap: 2, beats: [9, 20], corner: 0.3 };

const at = (path) => new URL(`../${path}`, import.meta.url);
const n = (v) => String(Math.round(v * 1000) / 1000);
const pt = ([x, y]) => `${n(x)} ${n(y)}`;
const arc = (r, sweep, to) => `A${n(r)} ${n(r)} 0 0 ${sweep} ${pt(to)}`;

const bar = (w, h, q) => `M0 ${n(q)}${arc(q, 1, [q, 0])}H${n(w - q)}${arc(q, 1, [w, q])}V${n(h - q)}${arc(q, 1, [w - q, h])}H${n(q)}${arc(q, 1, [0, h - q])}Z`;

/** One beat: a half circle on the line x, standing on `foot`, less the beat before it and a gap. Corners are true arcs of radius q. */
function beat(x, foot, r, before, gap, q) {
  const cy = foot - r;
  const inset = r - q;
  const push = ([px, py], c, to) => {
    const [dx, dy] = [px - x, py - c];
    const k = to / Math.hypot(dx, dy);
    return [x + dx * k, c + dy * k];
  };
  const reach = Math.sqrt(inset ** 2 - q ** 2);
  const start = `M${pt([x, cy - reach])}${arc(q, 1, push([x + q, cy - reach], cy, r))}`;
  if (!before) return `${start}${arc(r, 1, push([x + q, cy + reach], cy, r))}${arc(q, 1, [x, cy + reach])}Z`;
  const c = foot - before;
  const cut = before + gap + q;
  const low = c - Math.sqrt(cut ** 2 - q ** 2);
  // Where the beat's edge meets the cut.
  const d = c - cy;
  const my = (inset ** 2 - cut ** 2 + d ** 2) / (2 * d);
  const tip = [x + Math.sqrt(inset ** 2 - my ** 2), cy + my];
  return `${start}${arc(r, 1, push(tip, cy, r))}${arc(q, 1, push(tip, c, cut - q))}${arc(cut - q, 0, push([x + q, low], c, cut - q))}${arc(q, 1, [x, low])}Z`;
}

function draw({ stem, gap, beats, corner }) {
  const radii = beats.map((b) => b / 2);
  const last = radii.at(-1);
  const x = stem + gap;
  return { width: x + last, height: HEIGHT, d: bar(stem, HEIGHT, corner) + radii.map((r, i) => beat(x, last * 2, r, radii[i - 1], gap, corner)).join("") };
}
export const mark = draw(FULL);
export const small = draw(SMALL);

const read = (path) => readFileSync(at(path), "utf8");
const token = (name) => read("src/app/globals.css").match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
const [blue, ink, white] = ["pulse-blue", "ink", "white"].map(token);
/** The header our emails still have. */
const emailHeader = read("public/email-templates/invite.html").match(/bgcolor="(#[0-9A-F]{6})" style="background:\1;padding:20px/)[1];

const svg = (w, h, inside, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w * k)}" height="${n(h * k)}" viewBox="0 0 ${n(w)} ${n(h)}">${inside}</svg>\n`;
/** The size the files open at: 96 high. */
const SCALE = 4;
const alone = (color) => svg(mark.width, HEIGHT, `<path fill="${color}" d="${mark.d}"/>`, SCALE);
/** To an even number, so an icon shown at half its size still starts on a whole pixel. */
const snap = (v) => Math.round(v / 2) * 2;
/** The mark in the middle of a square, `share` of its height. */
const tile = ({ size, share, ground, color, glyph = mark, corner = 0 }) => {
  const k = (size * share) / HEIGHT;
  return svg(size, size, `<rect width="${size}" height="${size}"${corner ? ` rx="${corner}"` : ""} fill="${ground}"/><path fill="${color}" transform="translate(${snap((size - glyph.width * k) / 2)} ${snap((size - HEIGHT * k) / 2)}) scale(${n(k)})" d="${glyph.d}"/>`);
};
/** The mark and the name. The name's capitals are 0.61 of the mark's height, in the middle of it. */
const lockup = (color, words) => {
  const k = (HEIGHT * 0.61) / WORD.cap;
  const x = mark.width + HEIGHT * 0.33;
  return svg(x + WORD.width * k, HEIGHT, `<path fill="${color}" d="${mark.d}"/><path fill="${words}" transform="translate(${n(x)} ${n((HEIGHT + WORD.cap * k) / 2)}) scale(${n(k)})" d="${WORD.d}"/>`, SCALE);
};

const code = `// Written by \`npm run logo\` (scripts/logo.mjs). Change the numbers there.
// The PulseARR mark: a P whose bowl is three beats, each bigger than the one before. MARK_SMALL has two, for icons of 16 to 20px.
export type Glyph = { width: number; height: number; d: string };
export const MARK: Glyph = ${JSON.stringify(mark)};
export const MARK_SMALL: Glyph = ${JSON.stringify(small)};
`;

export const FILES = {
  "src/components/mark.ts": code,
  "src/app/icon.svg": tile({ size: 32, share: 0.75, ground: blue, color: white, glyph: small, corner: 7 }),
  "public/brand/pulsearr-logo.svg": lockup(blue, ink),
  "public/brand/pulsearr-logo-white.svg": lockup(white, white),
  "public/brand/pulsearr-logo-ink.svg": lockup(ink, ink),
  "public/brand/pulsearr-mark.svg": alone(blue),
  "public/brand/pulsearr-mark-white.svg": alone(white),
  "public/brand/pulsearr-mark-ink.svg": alone(ink),
  "public/brand/pulsearr-app-icon.svg": tile({ size: 512, share: 0.58, ground: blue, color: white }),
};
/** Pictures for places that can't show an SVG: phones' home screens, app stores, social profiles and emails. */
const PICTURES = [
  ["src/app/apple-icon.png", 180, tile({ size: 180, share: 0.58, ground: blue, color: white })],
  ["public/brand/pulsearr-app-icon-1024.png", 1024, FILES["public/brand/pulsearr-app-icon.svg"]],
  ["public/brand/mark-reverse-56.png", 56, tile({ size: 56, share: 48 / 56, ground: emailHeader, color: white })],
];

const ICO_SIZES = [16, 32, 48];
const ICOS = ["src/app/favicon.ico", "site/favicon.ico"];
const ico = (pngs) => {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let from = head.length;
  pngs.forEach((png, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(ICO_SIZES[i], e);
    head.writeUInt8(ICO_SIZES[i], e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(from, e + 12);
    from += png.length;
  });
  return Buffer.concat([head, ...pngs]);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: sharp } = await import("sharp");
  Object.entries(FILES).forEach(([path, text]) => writeFileSync(at(path), text));
  await Promise.all(PICTURES.map(([path, size, text]) => sharp(Buffer.from(text), { density: 288 }).resize(size, size).flatten().png({ compressionLevel: 9 }).toFile(fileURLToPath(at(path)))));
  // An .ico is a list of PNGs: search engines and AI apps look for one at /favicon.ico.
  const pngs = await Promise.all(ICO_SIZES.map((s) => sharp(Buffer.from(FILES["src/app/icon.svg"]), { density: 864 }).resize(s, s).png({ compressionLevel: 9 }).toBuffer()));
  ICOS.forEach((path) => writeFileSync(at(path), ico(pngs)));
  console.log([...Object.keys(FILES), ...PICTURES.map(([path]) => path), ...ICOS].join("\n"));
}
