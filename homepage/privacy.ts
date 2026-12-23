// The privacy policy's words. `npm run homepage` turns it into site/privacy/index.html (scripts/homepage.mjs).
//
// It says what the product does today, so change it in the same pull request as the product. Check it before you:
//   turn on Google sign-in, PostHog or anything that calls a model (all three are off, so the page says so),
//   add an outside company that sees people's data, a cookie, or a new thing we store about someone,
//   change how long something is kept (prune_visits, take_rate, deploy/pulsearr-backup).
// tests/privacy.test.ts compares the cookies and times below with the code that sets them.
import { each, mark } from "./draw.ts";
import { APP, foot, head, HOME, LINKS, PRIVACY } from "./shell.ts";

const TITLE = "Privacy policy: PulseARR";
const ABOUT = "What PulseARR collects, why we need it, how long we keep it, and how you can see, change or delete it.";
const UPDATED = "Dec 23, 2026";
const LOGO_SIZE = 28;
export const CONTACT = "privacy@perceptric.com";
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;

type Row = readonly [term: string, text: string];
type Section = { id: string; title: string; body: string };

const rows = (list: readonly Row[]) => `<dl class="pairs">${each(list, ([term, text]) => `<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl>`;
const bullets = (list: readonly string[]) => `<ul>${each(list, (text) => `<li>${text}</li>`)}</ul>`;

/** The cookies public/js/pulse.js sets on a customer's website. */
export const COOKIES: readonly Row[] = [
  ["pulsearr_visitor_id", "A random ID, so a returning visitor counts as the same visitor. It lasts one year from the last visit."],
  ["pulsearr_visit", "This visit: its ID, its first page and the website it came from. It lasts 30 minutes from the last page."],
  ["pulsearr_person", "A short code made from the website's own user ID, so two people who share a browser don't get mixed up. It's only set when someone signs in, and it lasts one year."],
  ["pulsearr_consent", "Remembers that the visitor said yes, on websites that ask first. It lasts one year."],
];

const KEPT: readonly Row[] = [
  ["Your beta list signup", "Until you ask us to remove it"],
  ["Your workspace", "Until its owner deletes it"],
  ["Your email address and sign-in records", "Until you ask us to close your account"],
  ["Stripe data", "Until you disconnect that Stripe account or delete the workspace"],
  ["Pages and actions of visitors who aren't identified", "90 days"],
  ["Everything else about those visitors, such as their first source", "13 months after their last visit"],
  ["Pages and actions of people a website has identified, and of paying customers", "13 months"],
  ["The profiles of those people and customers", "Until the company that uses PulseARR deletes them, the website or the workspace"],
  ["Scrambled IP addresses that stop abuse", "About a day. The one saved with a beta list signup stays as long as the signup does."],
  ["Backups", "Up to about three months, so something you delete can stay in a backup for that long before it's gone there too"],
];

const HELPERS: readonly Row[] = [
  ["OVHcloud", "Runs the server that holds the app and its database, in Canada."],
  ["Hostinger", "Hosts this website. Like most web hosts, it can see the IP addresses that load the page."],
  ["Resend", "Delivers our emails, such as sign-in codes and team invites, from the United States."],
  ["Stripe", "Sends us your billing data once you connect it. Your own agreement with Stripe covers what it does with that data."],
  ["Titan", "Runs our mailbox, so it handles the emails you send us."],
];

const REASONS: readonly Row[] = [
  ["To give you the service you signed up for", "Your account, your Stripe data and your website's visits. The legal basis is our contract with you."],
  ["To write to you about the beta", "Your email. The legal basis is your consent, which you can take back at any time."],
  ["To keep PulseARR safe and working", "Sign-in records, scrambled IP addresses and error logs. The legal basis is our legitimate interest in stopping abuse and fixing problems."],
  ["To follow the law", "Whatever a valid legal request or a tax rule requires of us."],
];

const SECTIONS: readonly Section[] = [
  {
    id: "who",
    title: "Who this is for",
    body: `
<p>PulseARR is made by Perceptric LLC, so "we" and "us" on this page mean Perceptric. PulseARR shows software companies which channels bring in paying customers, and that means we handle data about a few different groups of people:</p>
${bullets([
  `<a href="#beta">People on our beta list</a>`,
  `<a href="#account">People with a PulseARR account</a>, and the teammates they invite`,
  `<a href="#stripe">Customers in a Stripe account</a> that someone connects to PulseARR`,
  `<a href="#visitors">Visitors to a website</a> that uses PulseARR`,
])}
<p>For the first two groups, we decide how the data is used. For the last two, the company that uses PulseARR decides, and we handle the data on its behalf. Privacy laws call that company the "controller" and us the "processor."</p>`,
  },
  {
    id: "beta",
    title: "If you join the beta list",
    body: `
<p>We save your email address, the date, and the fact that you signed up on this website. We'll use your email to tell you when your spot opens and to write to you about PulseARR.</p>
<p>We also save a scrambled version of your IP address (the number that identifies your internet connection). It helps us spot one person sending hundreds of signups, and we never save the address itself with your signup.</p>
<p>This website sets no cookies and has no trackers. The made-up name you see at the top of the homepage is picked in your browser, and it isn't saved or sent anywhere.</p>`,
  },
  {
    id: "account",
    title: "If you have an account",
    body: `
<p>We keep your email address, your workspace's name, and each person's role on the team. Your teammates can see your email, so they know who has access. If you invite someone, we use their email to send the invite and to let them in.</p>
<p>You sign in with a code we email you, so there's no password to store. Each time you sign in, we record the time, your IP address and the type of browser, because that helps us notice when someone else gets in.</p>
<p>The app stores a few things in your browser: what keeps you signed in, the workspace you last opened, and which good news you've already seen. When you connect Stripe, it also sets one cookie, <code>pulsearr_stripe_state</code>, for 10 minutes, which checks that the request really came from you.</p>`,
  },
  {
    id: "stripe",
    title: "If you connect Stripe",
    body: `
<p>PulseARR gets read-only access, so it can look at your billing but can't move money or change anything. We copy the records we need to work out your revenue and keep them up to date:</p>
${bullets([
  "Customers, with the details you hold in Stripe, such as name, email, phone number and address",
  "Subscriptions, products, prices and coupons",
  "Invoices, payments and refunds",
  "Your Stripe account's name (or its email, if it has no name) and its currency",
])}
<p>Full card numbers stay with Stripe and never reach us. A payment record can include the card's brand, its last four digits, its expiry date and its country, since Stripe adds those to each payment.</p>
<p>We encrypt the keys that connect us to Stripe before we save them. When you disconnect a Stripe account in Settings, we delete its keys and every record we copied from it.</p>`,
  },
  {
    id: "visitors",
    title: "If you visit a website that uses PulseARR",
    body: `
<p>A company that uses PulseARR adds our script to its own website. When you visit, the script sends us:</p>
${bullets([
  "The pages you open. We drop the extra text after the question mark in an address, and we take out email addresses and long codes that sit inside it.",
  "The website you came from, and any campaign tags in the link you clicked",
  "Your type of device, browser and operating system",
  "Actions the company chose to record, such as starting a trial",
])}
<p>We use your IP address to look up your country and to block bots and abuse. The lookup happens on our own server, and we never save your address with your visit.</p>
<p>Until the website tells us who you are, you show up under a made-up name with a cartoon animal's face. Once you sign in or buy something there, the company can send us your user ID, name, email and a few other details it picks. PulseARR can then match you to your record in that company's Stripe account, so the company can see which channel brought you in.</p>
<p>We don't follow you between websites that belong to different companies, and we don't build a profile of you from several of them. Each company sees only its own visitors.</p>
<p>If you'd like to see or delete this data, it's usually quickest to ask the company whose website you visited, since it can delete your record itself. You're also welcome to write to us, and we'll pass your request on.</p>`,
  },
  {
    id: "cookies",
    title: "Cookies on those websites",
    body: `
<p>A cookie is a small file a website saves in your browser. Our script sets these on the website you're visiting, and no other website can read them:</p>
${rows(COOKIES)}
<p>The script also sets a test cookie when it starts, to see what your browser allows, and removes it right away.</p>
<p>The company that owns the website decides whether to ask you first. Many places, including the EU and the UK, usually require a yes for cookies like these, so the script can wait for one before it sets anything. You can also clear or block cookies in your browser's settings. The script doesn't read "Do Not Track" signals today.</p>`,
  },
  {
    id: "why",
    title: "Why we use it",
    body: `
${rows(REASONS)}
<p>We don't sell personal data, and we don't use it for ads. PulseARR has no analytics or ad tools from other companies on this website or in the app. It doesn't send your data to an AI company either.</p>`,
  },
  {
    id: "helpers",
    title: "Who helps us run PulseARR",
    body: `
<p>A few companies handle data for us, and each one gets only what its job needs:</p>
${rows(HELPERS)}
<p>We'd also share data if the law required it.</p>
<p>These companies may handle data outside your country, mainly in Canada and the United States. When the law where you live asks for extra protection, we rely on approved contract terms, such as the EU's Standard Contractual Clauses.</p>`,
  },
  {
    id: "kept",
    title: "How long we keep it",
    body: rows(KEPT),
  },
  {
    id: "safe",
    title: "How we protect it",
    body: `
<p>Data is encrypted on its way between you and us. The keys that open your Stripe data are encrypted again before we save them. The database checks every request, so people can only read the workspaces they belong to.</p>
<p>No system is perfectly safe, so if you ever spot a problem, please tell us at ${mail}. We'd be grateful, and we'll look into it.</p>`,
  },
  {
    id: "choices",
    title: "Your choices",
    body: `
<p>You can do a lot of this yourself in the app. The person who owns a workspace can delete it in Settings, and owners and admins can delete a visitor, a website or a Stripe connection. What you delete goes away right then, apart from backups. If a visitor is also a paying customer, their Stripe record stays until you disconnect that Stripe account, because your revenue numbers depend on it.</p>
<p>Depending on where you live, the law may also give you the right to:</p>
${bullets([
  "See the data we have about you, or get a copy of it",
  "Correct it or have it deleted",
  "Object to how we use it, or ask us to limit that",
  "Take back your consent, for example by leaving the beta list",
])}
<p>We're happy to help with these wherever you live. Write to ${mail} from the email address your request is about, so we know it's you, and we'll reply within 30 days. There's no button for closing your account yet, so that's the address for it too. If our answer doesn't help, you can also complain to your local data protection authority.</p>
<p>If your company needs a data processing agreement (a contract about how we handle data for you), ask us at the same address.</p>`,
  },
  {
    id: "children",
    title: "Children",
    body: `<p>PulseARR is made for businesses, and it isn't meant for anyone under 16. If you think a child has given us their data, please tell us and we'll delete it.</p>`,
  },
  {
    id: "changes",
    title: "When this page changes",
    body: `<p>We'll update this page as PulseARR grows, and the date at the top will tell you when we last did. If a change matters to you, such as a new use of your data, we'll email account holders before it starts.</p>`,
  },
  {
    id: "contact",
    title: "Talk to us",
    body: `
<p>If anything here is unclear, or you'd like to know what we have about you, write to ${mail}. No question is too small.</p>
<address>Perceptric LLC<br>16192 Coastal Highway<br>Lewes, DE 19958<br>United States</address>
<p>Thanks for taking the time to read this. We want you to feel at ease with how we look after your data.</p>`,
  },
];

export const privacyPage = (parts: { css: string }) => `${head({ title: TITLE, about: ABOUT, address: `${HOME}${PRIVACY.slice(1)}`, css: parts.css })}
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="PulseARR, to the homepage">${mark(LOGO_SIZE)}<span>PulseARR</span></a>
    <nav class="links" aria-label="Main">${each(LINKS, ([h, t]) => `<a href="/${h}">${t}</a>`)}</nav>
    <a class="login" href="${APP}/">Log in</a>
    <a class="button" href="/#start">Join the beta</a>
  </div>
</header>
<main id="main" class="wrap doc">
<div class="doc-head">
  <h1>Privacy policy</h1>
  <p class="lead">Your data is yours, so here's what PulseARR collects and why we need it, along with how you can see, change or delete it.</p>
  <p class="muted">Last updated ${UPDATED}</p>
  <section class="short" aria-labelledby="short">
    <h2 id="short">The short version</h2>
    ${bullets([
      "We don't sell your data or use it for ads.",
      "PulseARR can read your Stripe account but can't change it, and full card numbers never reach us.",
      "A website visitor's IP address tells us their country, and we never save it with their visit.",
      "You can delete a visitor, a website, a Stripe connection or your whole workspace whenever you like.",
    ])}
  </section>
</div>
<nav class="toc" aria-label="On this page"><ol>${each(SECTIONS, (s) => `<li><a href="#${s.id}">${s.title}</a></li>`)}</ol></nav>
<article>
${each(SECTIONS, (s) => `<section aria-labelledby="${s.id}"><h2 id="${s.id}">${s.title}</h2>${s.body}</section>`)}
</article>
</main>
${foot("/", "© 2026 Perceptric LLC. PulseARR is made by Perceptric.")}
</body>
</html>
`;
