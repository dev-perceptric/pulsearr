// How to connect an AI app (pulsearr.com/mcp/). `npm run homepage` turns it into site/mcp/index.html. The directories of Claude
// and ChatGPT link here. The steps are the ones in Settings → AI apps (src/app/(app)/settings/ai/AiSettings.tsx): change both together.
// tests/mcp-page.test.ts compares the tools and limits below with the server.
import { table, top } from "./doc.ts";
import { each } from "./draw.ts";
import { APP, foot, head, HOME, MCP, PRIVACY } from "./shell.ts";

export const ADDRESS = `${APP}/mcp`;
export const HELP = "hello@perceptric.com";

/** Every tool the server has, and what a person gets from it. */
export const TOOLS: readonly (readonly [tool: string, reads: string])[] = [
  ["get_workspace", "Your workspace's name, currency, websites, Stripe accounts and 30-day goal"],
  ["get_metrics", "MRR, ARR, churn, retention, lifetime value and the other subscription metrics, beside the days before"],
  ["get_metric_history", "One metric by day, week, month, quarter or year"],
  ["get_metric_changes", "The customers behind a change in a metric"],
  ["get_overview", "Visitors, new customers and new MRR, beside the days before"],
  ["get_breakdown", "Traffic and new revenue by channel, source, campaign, first page, country, device and more"],
  ["list_new_customers", "New customers, what they started paying and where they came from"],
  ["get_pages", "Every page, with the new customers and new MRR of the people who read it"],
  ["get_page", "One page: its views, and where people were before and after it"],
  ["get_links", "The links people used to leave for other websites"],
  ["list_visitors_now", "Who did something on your website in the last 5 minutes"],
  ["list_visitors", "Your visitors, with a search"],
  ["get_visitor", "One visitor's path, from their first visit to their payments"],
  ["get_feed", "New customers, upgrades, downgrades, cancellations, failed payments and refunds"],
];

const steps = (list: readonly string[]) => `<ol class="howto">${each(list, (s) => `<li>${s}</li>`)}</ol>`;
const address = `<p class="address"><code>${ADDRESS}</code></p>`;

const SECTIONS: readonly { key: string; title: string; body: string }[] = [
  {
    key: "before",
    title: "Before you start",
    body: `<p>You need a PulseARR account with a workspace. <a href="${APP}/signup">Create one</a> if you don't have it yet, then connect Stripe and add the script to your website, so there are numbers to ask about.</p>
<p>This is PulseARR's MCP address. You'll paste it into your AI app:</p>${address}`,
  },
  {
    key: "claude",
    title: "Connect Claude",
    body: `${steps(['Open <a href="https://claude.ai/customize/connectors">Claude\'s connectors</a>, select <b>Add</b>, then <b>Add custom connector</b>.', "Paste the address above, then select <b>Continue</b> and <b>Add</b>.", "Select <b>Connect</b> and sign in to PulseARR.", "Pick the workspace Claude can read, then select <b>Allow</b>."])}<p>On a Team or Enterprise plan, an owner adds PulseARR first, and then each person connects.</p>
<p>In Claude Code, run this command. Then type <code>/mcp</code>, pick <b>pulsearr</b> and sign in.</p><p class="address"><code>claude mcp add --transport http pulsearr ${ADDRESS}</code></p>`,
  },
  {
    key: "chatgpt",
    title: "Connect ChatGPT",
    body: `${steps(['Open <a href="https://chatgpt.com/plugins">ChatGPT\'s plugins</a>, select the plus button, then <b>Add custom MCP server</b>.', "Name it PulseARR and paste the address above.", "Choose <b>OAuth</b> to sign in, then select <b>Create as a plugin</b>.", "Pick the workspace ChatGPT can read, then select <b>Allow</b>."])}<p>If you don't see the option, your plan or your workspace's admin may not allow it.</p>`,
  },
  {
    key: "others",
    title: "Connect another app",
    body: `<p>Any app that supports remote MCP servers and OAuth sign-in works. Paste the address where the app adds an MCP server, sign in and select <b>Allow</b>. There's no key to fill in.</p>`,
  },
  {
    key: "ask",
    title: "Things to ask",
    body: `<ul class="asks">${each(["Which channel brought in the most new MRR this month?", "How did our MRR change this quarter, and which customers changed it?", "What do people read before they start paying?", "Who canceled in the last 30 days, and what were they paying?", "How close are we to our 30-day goal?"], (q) => `<li>${q}</li>`)}</ul>`,
  },
  {
    key: "reads",
    title: "What it can read",
    body: `<p>PulseARR has ${TOOLS.length} tools, and all of them only read. Your AI app can't change or delete anything in PulseARR or Stripe.</p>${table(["Tool", "What you get"], TOOLS.map(([tool, reads]) => [`<code>${tool}</code>`, reads]))}<p>Money is in your workspace's currency and days are in UTC. Page numbers go back 90 days. A connection can make 120 requests a minute.</p>`,
  },
  {
    key: "data",
    title: "Your data",
    body: `<p>One connection reads one workspace, and only after you allow it. The answers can include the names, emails and website visits of your visitors and customers, and what they pay. That data goes to the AI app you connected, which handles it under its own terms.</p>
<p>Card numbers are never included, because PulseARR doesn't have them. The <a href="${PRIVACY}">Privacy Policy</a> has the details.</p>`,
  },
  {
    key: "disconnect",
    title: "Change or end a connection",
    body: `<p>In PulseARR, open <b>Settings</b>, then <b>AI apps</b>. You'll see each connected app and when it was last used. Disconnect one there and it loses access right away. Owners and admins can disconnect anyone's.</p>
<p>To switch to another workspace, disconnect the app, connect it again and pick the other one.</p>`,
  },
  {
    key: "help",
    title: "If something isn't working",
    body: `<ul class="dots"><li><b>The app says there are no numbers yet.</b> Check that Stripe is connected and the script is on your website.</li><li><b>The app asks you to sign in again.</b> A connection ends after 60 days without use. Select <b>Connect</b> to start a new one.</li><li><b>A page or link is missing.</b> Ask about the last 90 days or fewer.</li></ul>
<p>Still stuck? Write to <a href="mailto:${HELP}">${HELP}</a> and we'll help.</p>`,
  },
];

const TITLE = "Connect your AI app to PulseARR";
export const mcpPage = (parts: { css: string }) => `${head({ title: "MCP server: PulseARR", about: "Connect Claude, ChatGPT or another AI app to PulseARR, and ask about your revenue and website traffic in your own words.", address: `${HOME}${MCP.slice(1)}`, css: parts.css })}
${top()}
<main id="main" class="wrap doc guide">
<div class="doc-head">
  <h1>${TITLE}</h1>
  <p>Ask Claude, ChatGPT or another AI app about your revenue and website traffic, and get answers from your own numbers.</p>
</div>
<nav class="toc" aria-label="Contents"><ol>${each(SECTIONS, (s) => `<li><a href="#${s.key}">${s.title}</a></li>`).replaceAll("'", "’")}</ol></nav>
<article>${each(SECTIONS, (s) => `<section aria-labelledby="${s.key}"><h2 id="${s.key}">${s.title}</h2>${s.body}</section>`).replaceAll("'", "’")}</article>
</main>
${foot("/", "© 2026 Perceptric LLC. All rights reserved.")}
</body>
</html>
`;
