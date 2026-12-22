import { LinkIcon } from "./Icons";
import { Avatar } from "./ui";

// The logo beside a traffic source, for the names src/lib/visits.ts knows. The files are in public/sources, so showing
// one never tells another company who is looking at what. Any other source gets its first letter.

const LOGOS: Record<string, string> = {
  ChatGPT: "chatgpt",
  Perplexity: "perplexity",
  Gemini: "gemini",
  Claude: "claude",
  Copilot: "copilot",
  Google: "google",
  Bing: "bing",
  DuckDuckGo: "duckduckgo",
  Yahoo: "yahoo",
  X: "x",
  LinkedIn: "linkedin",
  Facebook: "facebook",
  Instagram: "instagram",
  Reddit: "reddit",
  YouTube: "youtube",
  TikTok: "tiktok",
  "Product Hunt": "product-hunt",
  GitHub: "github",
};

/** 18px, decoration only: the source's name is always written next to it. */
export function SourceIcon({ label, known = true }: { label: string; known?: boolean }) {
  const file = Object.hasOwn(LOGOS, label) ? LOGOS[label] : null;
  // eslint-disable-next-line @next/next/no-img-element -- a 1 KB file from our own domain, nothing to resize
  if (file) return <img src={`/sources/${file}.png`} width={18} height={18} alt="" className="size-[18px] shrink-0" />;
  if (label === "Direct") return <LinkIcon size={18} className="text-muted" />;
  return <Avatar square label={known ? label : "?"} size={18} />;
}
