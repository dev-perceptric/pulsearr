// Everything the app does today, for the homepage and the pricing page. One list, so the two can't drift apart.
// A line goes in here once the feature works in the app, and comes out when it's removed (tests/pricing.test.ts).
import { each, icon } from "./draw.ts";

type Group = { icon: string; title: string; list: string[] };

export const ANALYTICS: Group[] = [
  {
    icon: "chart-no-axes-column",
    title: "Traffic",
    list: ["Visitors, day by day", "Sources, channels and campaigns", "First pages people land on", "Countries, with a map", "Devices, browsers and systems", "Filters you can stack on the Overview", "Any dates, compared with the period before"],
  },
  {
    icon: "share-2",
    title: "Revenue by channel",
    list: ["New MRR for each source and campaign", "New MRR for each country, device and first page", "New customers and churned MRR by channel", "Conversion rate", "New MRR per visitor", "How many customers from each channel stay", "What a customer from each channel is worth", "Stripe customers matched to their first visit"],
  },
  {
    icon: "users",
    title: "Visitors",
    list: ["A made-up name and face for anonymous visitors", "Real names for people who sign in or pay", "Each person's path, from first page to payment", "One profile for someone who uses several browsers", "Search by name, email or user ID"],
  },
  {
    icon: "circle-dollar-sign",
    title: "Subscriptions",
    list: ["MRR, ARR and net new MRR", "New, expansion and reactivation MRR", "Contraction and churned MRR", "Customer churn and revenue churn", "NRR and GRR, the revenue you keep", "Customer lifetime value and ARPU", "Quick ratio", "Active and new customers", "The customers behind each change", "A check against Stripe every night"],
  },
  {
    icon: "bell",
    title: "Goals, feed and reports",
    list: ["A 30-day goal for new MRR", "Your own goals, such as a trial started", "New customers and upgrades as they happen", "Downgrades and cancellations, with the reason given in Stripe", "Failed payments and refunds", "A weekly email with your MRR, what moved it and who left"],
  },
  {
    icon: "plug",
    title: "Setup and team",
    list: ["One small script, about 3 KB", "Step-by-step guides for nine kinds of website", "A ready-made prompt for your AI coding agent", "Read-only Stripe connection", "Up to 20 websites in one workspace", "Invites, with owner, admin and member roles", "An MCP server, so Claude, ChatGPT and other AI apps can answer questions about your numbers", "A script that can wait for cookie consent"],
  },
];

/** The homepage says "Coming soon" beside Companies, and leaves it out of the answers, until this is true (docs/plans.md, Turning it on). */
export const COMPANIES_OUT = false;
export const SOON = `<span class="soon">Coming soon</span>`;

export const COMPANIES: Group = {
  icon: "building",
  title: "Companies",
  list: ["The names of businesses that visit", "Industry, size and location", "The pages each company read", "Who came, and how often", "A score out of 100, with the reasons behind it", "A list of companies that look ready to buy", "Companies you choose to watch", "An email when a watched company returns"],
};

const group = (g: Group) => `<li><h4>${icon(g.icon, 20)}${g.title}</h4><ul>${each(g.list, (t) => `<li>${icon("check", 18)}<span>${t}</span></li>`)}</ul></li>`;

/** Every feature, grouped, with the plan it belongs to. */
export const features = (out = true) => `
<div class="all">
  <div class="all-part"><h3>In both plans</h3><ul class="groups">${each(ANALYTICS, group)}</ul></div>
  <div class="all-part extra"><h3>Added with Analytics + Companies${out ? "" : SOON}</h3><ul class="groups">${group(COMPANIES)}</ul></div>
</div>`;
