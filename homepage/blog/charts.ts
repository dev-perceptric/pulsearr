// The charts inside articles, called from the Markdown with {{chart:name}}. The numbers are the demo's (homepage/sample.ts), or a made-up $100 sale.
import { count, money } from "../draw.ts";

type Bar = { name: string; value: number; lit?: boolean };
const bars = (list: readonly Bar[], most: number, say: (n: number) => string) =>
  list.map(({ name, value, lit }) => `<div class="b${lit ? " lit" : ""}"><span>${name}</span><i><u style="width:${((Math.abs(value) / most) * 100).toFixed(1)}%"></u></i><b>${say(value)}</b></div>`).join("");
const change = (n: number) => `${n > 0 ? "+" : "−"}${money(Math.abs(n))}`;

const VISITORS: Bar[] = [{ name: "Google", value: 3925 }, { name: "X", value: 2082 }, { name: "Direct", value: 2075 }, { name: "Product Hunt", value: 1529 }, { name: "ChatGPT", value: 607, lit: true }];
const REVENUE: Bar[] = [{ name: "ChatGPT", value: 1289, lit: true }, { name: "Google", value: 1036 }, { name: "Direct", value: 591 }, { name: "Product Hunt", value: 442 }, { name: "X", value: 294 }];
const MRR: Bar[] = [{ name: "New customers", value: 10904, lit: true }, { name: "Upgrades", value: 550, lit: true }, { name: "Came back", value: 98, lit: true }, { name: "Downgrades", value: -300 }, { name: "Canceled", value: -1476 }];
const STEPS = ["LinkedIn ad", "Google post", "Newsletter", "Direct visit"];
const MODELS: [string, number[]][] = [["First touch", [100, 0, 0, 0]], ["Last touch", [0, 0, 0, 100]], ["Last click, ignoring direct", [0, 0, 100, 0]], ["Linear", [25, 25, 25, 25]]];

const CHARTS: Record<string, string> = {
  channels: `<figure class="chart"><figcaption>The busiest channel and the best-paying one can be different</figcaption><div class="two"><div><h5>Visitors</h5>${bars(VISITORS, 3925, count)}</div><div><h5>New MRR</h5>${bars(REVENUE, 1289, money)}</div></div></figure>`,
  models: `<figure class="chart"><figcaption>One $100 sale, four ways to give credit</figcaption>${MODELS.map(([name, parts]) => `<div class="m"><span>${name}</span><div>${parts.map((v, i) => (v ? `<em class="s${i}" style="flex:${v}">${STEPS[i]} ${money(v)}</em>` : "")).join("")}</div></div>`).join("")}</figure>`,
  mrr: `<figure class="chart"><figcaption>Net new MRR over 13 weeks: +$9,776</figcaption>${bars(MRR, 10904, change)}</figure>`,
};
export function chart(name: string): string {
  const found = CHARTS[name];
  if (!found) throw new Error(`No chart is called "${name}"`);
  return found;
}
