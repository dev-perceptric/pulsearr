// Which file in public/logos belongs to which name, for every source, browser and system src/lib/visits.ts can name and
// every website builder the setup knows. Tested in tests/logos.test.ts: each name has a file and each file has a name.

const SOURCES: Record<string, string> = {
  ChatGPT: "chatgpt.svg",
  Perplexity: "perplexity.svg",
  Gemini: "gemini.svg",
  Claude: "claude.svg",
  Copilot: "copilot.svg",
  Grok: "grok.svg",
  DeepSeek: "deepseek.svg",
  Gmail: "gmail.svg",
  Outlook: "outlook.svg",
  Google: "google.svg",
  Bing: "bing.svg",
  DuckDuckGo: "duckduckgo.svg",
  Yahoo: "yahoo.png",
  Brave: "brave.svg",
  Ecosia: "ecosia.svg",
  Yandex: "yandex.png",
  Baidu: "baidu.svg",
  X: "x.svg",
  LinkedIn: "linkedin.svg",
  Facebook: "facebook.svg",
  Instagram: "instagram.svg",
  Threads: "threads.svg",
  Reddit: "reddit.svg",
  YouTube: "youtube.svg",
  TikTok: "tiktok.svg",
  Pinterest: "pinterest.svg",
  Bluesky: "bluesky.svg",
  "Hacker News": "hacker-news.svg",
  "Product Hunt": "product-hunt.svg",
  Messenger: "messenger.svg",
  Mastodon: "mastodon.svg",
  Snapchat: "snapchat.svg",
  GitHub: "github.svg",
  "Indie Hackers": "indie-hackers.svg",
  "Dev.to": "dev-to.svg",
  Medium: "medium.svg",
};

const BROWSERS: Record<string, string> = {
  Chrome: "chrome.svg",
  Safari: "safari.svg",
  Firefox: "firefox.svg",
  Edge: "edge.svg",
  Opera: "opera.svg",
  "Samsung Internet": "samsung-internet.svg",
  Vivaldi: "vivaldi.svg",
};

const SYSTEMS: Record<string, string> = {
  iOS: "apple.svg",
  macOS: "apple.svg",
  Android: "android.svg",
  Windows: "windows.svg",
  ChromeOS: "chrome.svg",
  Linux: "linux.svg",
};

/** By the value of a place in setupState.ts. */
const BUILDERS: Record<string, string> = {
  html: "html.svg",
  next: "nextjs.svg",
  wordpress: "wordpress.svg",
  webflow: "webflow.svg",
  framer: "framer.svg",
  shopify: "shopify.svg",
  squarespace: "squarespace.svg",
  wix: "wix.svg",
  gtm: "google-tag-manager.svg",
};

export const LOGOS = { source: SOURCES, browser: BROWSERS, os: SYSTEMS, builder: BUILDERS, tool: { Stripe: "stripe.svg", "Claude Code": "claude.svg", "Grok Build": "cursor.svg" } as Record<string, string> };
export type LogoOf = keyof typeof LOGOS;

/** The address of a name's logo, or null when there isn't one. An app's own browser (Instagram, TikTok) uses the
 *  logo it has as a source. */
export function logoOf(of: LogoOf, name: string | null | undefined): string | null {
  if (!name) return null;
  const at = (list: Record<string, string>) => (Object.hasOwn(list, name) ? list[name]! : null);
  const file = at(LOGOS[of]) ?? (of === "browser" ? at(SOURCES) : null);
  return file ? `/logos/${file}` : null;
}

/** The address of a country's flag by its two-letter code, or null when it isn't one. */
export const flagOf = (code: string | null | undefined): string | null => (code && /^[A-Z]{2}$/.test(code) ? `/flags/${code.toLowerCase()}.svg` : null);
