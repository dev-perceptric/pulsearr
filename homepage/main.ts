// What moves on the homepage. The page reads fine without it: every section is already in the HTML.
import { drawer, phosphor, plug, query, riffle, terminal, vault } from "@lucasmarkes/hairline";
import { mountFace, mountScene } from "../src/components/otto/stage.ts";
import { aliasOf, FACES } from "../src/components/critters.ts";
import { setReducedMotion } from "../src/lib/hairline/motion.ts";
import { mk } from "../src/lib/hairline/stage.ts";
import { mountPlans } from "./plans-main.ts";
import { mountHero } from "./scene.ts";

const id = <T extends Element = HTMLElement>(name: string) => document.getElementById(name) as unknown as T;
const all = <T extends Element = HTMLElement>(q: string, from: ParentNode = document) => [...from.querySelectorAll<T>(q)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");

/* ---------- the visitor reading this ---------- */

// A fresh random name each time. Nothing is stored and nothing is sent.
const you = crypto.randomUUID?.() ?? "c35a7d10-92be-4f0c-8d61-7e4b19a0f2c8";
{
  const { name, animal, coat } = aliasOf(you);
  const svg = mk("svg", { class: `face c-${coat}`, width: 28, height: 28, viewBox: "0 0 40 40", "aria-hidden": "true" });
  for (const s of FACES[animal]) mk(s.tag, { ...s.at, class: `${{ fur: "f", back: "b", white: "w", ink: "k", none: "n" }[s.fill]}${s.line ? " o" : ""}` }, svg);
  id("you-face").append(svg);
  id("you-name").textContent = name;
  id("you").hidden = false;
}

/* ---------- drawings ---------- */

const small = matchMedia("(max-width: 719px)").matches;
const scenes = [
  mountHero(id("scene-in"), "in", ["chatgpt", "google", "product-hunt", "youtube", "perplexity", "reddit"], small),
  mountHero(id("scene-out"), "out", ["+$99", "+$49", "+$49", "+$199", "+$99", "+$49"], small),
];
mountFace(id("otto-face"), "calm");
mountScene(id("otto"), "hello");
const FIGURES = { drawer, phosphor, plug, query, riffle, terminal, vault };
const figures = all("[data-figure]").map((el) => {
  const figure = FIGURES[el.dataset.figure as keyof typeof FIGURES](el, { theme: "light", intensity: 0.6, play: true });
  // They're pictures beside text that says the same, so a screen reader can skip them and the keyboard doesn't stop there.
  el.setAttribute("aria-hidden", "true");
  el.removeAttribute("tabindex");
  return figure;
});

/* ---------- the word in the headline, and the product's tabs ---------- */

let stopped = false;
const words = all("#word > span");
let word = 0;
const showWord = (n: number) => {
  word = n % words.length;
  words.forEach((w, i) => w.classList.toggle("on", i === word));
  id("word").style.width = `${words[word]!.offsetWidth}px`;
};
const fitWord = () => showWord(word);
if (document.fonts) void document.fonts.ready.then(fitWord);
addEventListener("resize", fitWord);
setInterval(() => {
  if (!stopped && !calm.matches && !document.hidden) showWord(word + 1);
}, 3000);

const product = id("product");
const tabs = all<HTMLButtonElement>('[role="tab"]');
const TURN = 9000;
let tab = 0;
let since = 0;
let chosen = false;
let inView = false;
function openTab(n: number) {
  tab = (n + tabs.length) % tabs.length;
  tabs.forEach((t, i) => {
    t.setAttribute("aria-selected", String(i === tab));
    t.tabIndex = i === tab ? 0 : -1;
    id(t.getAttribute("aria-controls")!).classList.toggle("on", i === tab);
  });
  since = 0;
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => {
    chosen = true;
    openTab(i);
    paint();
  });
  t.addEventListener("keydown", (e) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    chosen = true;
    openTab(to);
    tabs[tab]!.focus();
    paint();
  });
});
const turning = () => !stopped && !chosen && !calm.matches;
const paint = () => product.classList.toggle("turning", turning());
new IntersectionObserver(([e]) => (inView = e!.isIntersecting), { threshold: 0.35 }).observe(product);
setInterval(() => {
  if (!turning() || !inView || document.hidden || product.matches(":hover, :focus-within")) return;
  since += 250;
  product.style.setProperty("--turn", String(Math.min(1, since / TURN)));
  if (since >= TURN) {
    openTab(tab + 1);
    product.style.setProperty("--turn", "0");
  }
}, 250);

const pause = id<HTMLButtonElement>("pause");
pause.addEventListener("click", () => {
  stopped = !stopped;
  if (!stopped) chosen = false;
  pause.setAttribute("aria-pressed", String(stopped));
  document.documentElement.classList.toggle("stopped", stopped);
  setReducedMotion(stopped || calm.matches);
  for (const s of scenes) s.pause(stopped);
  for (const f of figures) f.update({ play: !stopped });
  paint();
});
calm.addEventListener("change", paint);
paint();

/* ---------- one customer's story ---------- */

const tale = id("tale");
const steps = all<HTMLButtonElement>("[data-go]", tale);
function goTo(n: number) {
  tale.dataset.step = String(n);
  for (const d of all("[data-from]", tale)) d.classList.toggle("known", Number(d.dataset.from) <= n);
  steps.forEach((b, i) => (i + 1 === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
}
let told = false;
steps.forEach((b, i) =>
  b.addEventListener("click", () => {
    told = true;
    goTo(i + 1);
  }),
);
goTo(calm.matches ? 4 : 1);
new IntersectionObserver(
  ([e], self) => {
    if (!e!.isIntersecting) return;
    self.disconnect();
    if (calm.matches) return;
    let n = 1;
    const next = setInterval(() => {
      if (told || n >= 4) return clearInterval(next);
      if (!stopped) goTo(++n);
    }, 2200);
  },
  { threshold: 0.5 },
).observe(tale);

/* ---------- questions for the MCP server ---------- */

const asks = all<HTMLButtonElement>("[data-ask]");
const answers = all(".answer");
asks.forEach((b, i) =>
  b.addEventListener("click", () => {
    asks.forEach((x, n) => x.setAttribute("aria-pressed", String(n === i)));
    answers.forEach((x, n) => x.classList.toggle("on", n === i));
  }),
);

mountPlans();

/* ---------- menu and the beta form ---------- */

const burger = id<HTMLButtonElement>("burger");
const menu = id("menu");
const openMenu = (on: boolean) => {
  menu.hidden = !on;
  burger.setAttribute("aria-expanded", String(on));
};
burger.addEventListener("click", () => openMenu(menu.hidden));
menu.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) openMenu(false);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) {
    openMenu(false);
    burger.focus();
  }
});

const join = id<HTMLFormElement>("join");
const email = id<HTMLInputElement>("email");
const note = id("join-note");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Up to three tries, since a phone on a train may lose the first. The app keeps one row per email. */
async function send(address: string): Promise<{ ok: boolean; error?: string }> {
  for (let left = 2; ; left--) {
    try {
      const r = await fetch("https://app.pulsearr.com/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: address, source: "site" }) });
      if (r.status < 500 || !left) return { ok: r.ok, error: ((await r.json().catch(() => ({}))) as { error?: string }).error };
    } catch {
      if (!left) return { ok: false, error: "We couldn't reach our server. Please try again in a moment." };
    }
    await wait(1500);
  }
}
join.addEventListener("submit", async (e) => {
  e.preventDefault();
  const address = email.value.trim();
  const fine = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
  const say = (text: string, bad = false) => {
    note.textContent = text;
    note.classList.toggle("bad", bad);
    email.setAttribute("aria-invalid", String(bad));
  };
  if (!fine) {
    say("Please enter an email like you@company.com.", true);
    return email.focus();
  }
  const button = join.querySelector("button")!;
  button.disabled = true;
  say("Saving your spot");
  const r = await send(address);
  button.disabled = false;
  if (!r.ok) return say(r.error ?? "We couldn't save that. Please try again.", true);
  say(`You're on the list, ${aliasOf(you).name}. We'll email you when your spot opens.`);
  email.value = "";
});
