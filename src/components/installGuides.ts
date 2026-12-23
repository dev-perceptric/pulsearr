// How to put the script on a website (/setup/website): the code, a guide for each place a website can be built with, and the
// prompt that hands the whole job to an AI agent. Menu names were checked against each company's own help pages on
// December 23, 2026 (`help` links to them). Tested in tests/install.test.ts.

/** What the code needs to know: where PulseARR runs, the website's key, and whether visitors are asked before cookies. */
export type Install = { app: string; key: string; wait?: boolean };

/** Holds calls such as pulsearr("identify") until the script has loaded, so none is lost. */
const QUEUE = "window.pulsearr=window.pulsearr||function(){(pulsearr.q=pulsearr.q||[]).push(arguments)}";
const src = (o: Install) => `${o.app}/js/pulse.js`;
const attrs = (o: Install) => `${o.wait ? 'data-consent="wait" ' : ""}data-site="${o.key}" src="${src(o)}"`;

/** For any page: two lines inside the head. */
export const pageScript = (o: Install) => `<script>${QUEUE}</script>\n<script defer ${attrs(o)}></script>`;

/** For React's JSX. Plain tags, because next/script loads after the page's own code and would lose a name sent as the page
 *  opens. No id="pulsearr" on them either: browsers make an element's id a global, which would hide the function. */
export const nextScript = (o: Install) => `<script dangerouslySetInnerHTML={{ __html: \`${QUEUE}\` }} />\n<script defer ${attrs(o)} />`;

const indent = (code: string, by: number) => code.split("\n").map((l) => " ".repeat(by) + l).join("\n");
export const nextLayout = (o: Install) => `export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
${indent(nextScript(o), 8)}
      </head>
      <body>{children}</body>
    </html>
  )
}`;

/** For Google Tag Manager, which takes data-site off a plain script tag. */
export const tagManagerScript = (o: Install) => `<script>
${QUEUE};
(function () {
  var s = document.createElement("script");
  s.src = "${src(o)}";
  s.setAttribute("data-site", "${o.key}");${o.wait ? '\n  s.setAttribute("data-consent", "wait");' : ""}
  document.head.appendChild(s);
})();
</script>`;

export const CONSENT_CODE = `// When they accept
pulsearr("consent")

// When they change their mind
pulsearr("revoke")`;
export const IDENTIFY_CODE = `pulsearr("identify", {
  user_id: user.id,
  email: user.email,
  name: user.name
})`;
export const RESET_CODE = `pulsearr("reset")`;
export const CHECKOUT_CODE = `const visitor = req.cookies.pulsearr_visitor_id

const session = await stripe.checkout.sessions.create({
  mode: "subscription",
  // Everything you already send stays as it is
  subscription_data: {
    metadata: visitor ? { pulsearr_visitor_id: visitor } : {}
  }
})`;

/** The code on its own, for Settings, where someone looks up one piece. */
export const snippets = (o: Install): { label: string; code: string }[] => [
  { label: "Every page, inside the head", code: pageScript(o) },
  { label: "After someone signs up or signs in", code: IDENTIFY_CODE },
  { label: "When they sign out", code: RESET_CODE },
  { label: "Stripe Checkout, on your server", code: CHECKOUT_CODE },
  { label: "Every page, if you ask for cookie consent", code: pageScript({ ...o, wait: true }) },
  { label: "In your cookie banner", code: CONSENT_CODE },
];

// ---------- The guides ----------

/** Words between ** are a menu, a button or a field, as the person sees it. Words between ` are code. */
export type GuideStep = { do: string; why?: string; list?: [string, string][]; code?: (o: Install) => string };
export type Guide = {
  value: string;
  label: string;
  /** What it takes, before they start. */
  before: string;
  script: (o: Install) => string;
  steps: GuideStep[];
  /** What goes wrong here most often. */
  stuck: [string, string][];
  help?: { label: string; href: string };
};

const SEEN = "Open your website in a private window, right-click the page and choose **View page source**. Search it for `pulse.js`. If it's there, the script is on.";

export const GUIDES: Guide[] = [
  {
    value: "html",
    label: "Any website",
    before: "You need to be able to edit your website's code. It takes about 5 minutes.",
    script: pageScript,
    steps: [
      {
        do: "Open the file that holds your website's `<head>`.",
        why: "Most websites keep it in one shared file, so you only paste once. If your pages are separate .html files with nothing shared, you'll need to do it in each one.",
        list: [
          ["Plain HTML", "each `.html` file"],
          ["React or Vue with Vite", "`index.html`"],
          ["Astro", "`src/layouts/Layout.astro`"],
          ["SvelteKit", "`src/app.html`"],
          ["Laravel", "`resources/views/layouts/app.blade.php`"],
          ["Rails", "`app/views/layouts/application.html.erb`"],
          ["Django", "your `base.html` template"],
        ],
      },
      { do: "Find `</head>` and paste the script on a new line right above it.", why: "Paste both lines as they are. The first one holds on to anything your site sends before the second one has loaded.", code: () => "<head>\n  <title>Your website</title>\n  ...\n  <!-- Paste the script here -->\n</head>" },
      { do: "Check for parts of your website that are built separately.", why: "Blogs, help centers and apps often have their own head. Add the same script there too, so a visitor is followed from the first article to the sign-up." },
      { do: "Save the file and publish your website.", why: "If you use a cache or a service such as Cloudflare, clear it so visitors get the new page." },
      { do: SEEN },
    ],
    stuck: [
      ["It's in my code but not in the page source", "The change may not be published yet, or a cache still serves the old page. Publish again, clear the cache and look in a new private window."],
      ["The browser's console mentions Content Security Policy", "Your site has a list of addresses it may load from. Add `https://app.pulsearr.com` to both `script-src` and `connect-src`, and allow the first line of the script the way you allow your other inline scripts."],
    ],
  },
  {
    value: "next",
    label: "Next.js",
    before: "You need your project's code. It takes about 5 minutes.",
    script: nextScript,
    steps: [
      { do: "Open your root layout: `app/layout.tsx`, or `src/app/layout.tsx`.", why: "It wraps every page, so you only add the script once. With more than one root layout, add it to each." },
      { do: "Paste the script inside `<head>`, above `<body>`.", why: "If your layout has no `<head>`, add one as shown here.", code: nextLayout },
      { do: "Still on the Pages Router? Use `pages/_document.tsx` instead.", why: "Paste it inside the `<Head>` that comes from `next/document`. If the file doesn't exist yet, create it." },
      { do: "Keep these as plain script tags.", why: "`next/script` starts after your page's own code, so a name you send as the page opens would be lost." },
      { do: "Deploy, then open your live website.", why: "Moving between pages is counted for you. Visits on localhost aren't, so your own testing stays out of your numbers." },
      { do: SEEN },
    ],
    stuck: [
      ["The browser's console mentions Content Security Policy", "Add `https://app.pulsearr.com` to `script-src` and `connect-src` where you set the policy, usually `next.config` or `proxy.ts` (`middleware.ts` in older projects). If you use a nonce, put it on both tags."],
      ["Nothing shows on a preview address", "Only visits on the address you added here, and its subdomains, are counted. A preview address such as `vercel.app` is left out."],
    ],
  },
  {
    value: "wordpress",
    label: "WordPress",
    before: "You need to be an administrator. It takes about 5 minutes, with a free plugin and no theme files to edit.",
    script: pageScript,
    steps: [
      { do: "In your WordPress dashboard, open **Plugins**, then **Add Plugin**. Search for WPCode, then press **Install Now** and **Activate**.", why: "Several plugins have similar names. You want the one that starts with WPCode. If you already use a plugin for header code, you can use that instead." },
      { do: "Open **Code Snippets**, then **Header & Footer**.", why: "You'll see three boxes: Header, Body and Footer." },
      { do: "Paste the script in the **Header** box.", why: "If something is in there already, leave it and paste the script on a new line below." },
      { do: "Press **Save Changes**." },
      { do: "Clear your cache.", why: "WPCode tries to do this for you. If you use a cache plugin, or your host has its own cache, it helps to clear that too. Until then, visitors may get the old page." },
      { do: SEEN },
    ],
    stuck: [
      ["Visits only show up after I scroll or click", "A speed plugin is holding scripts back. In WP Rocket, open **File Optimization** and add `pulse.js` to the exclusions under **Delay JavaScript execution**. Other speed plugins have a similar setting."],
      ["I can't install plugins on WordPress.com", "Plugins there depend on your plan. If yours doesn't include them, you'd need to upgrade first."],
      ["I'd rather not add a plugin", "Paste the script above `</head>` in the `header.php` of a child theme. In the main theme, the next update would remove it."],
    ],
    help: { label: "WPCode's guide", href: "https://wpcode.com/how-to-add-header-and-footer-code-in-wordpress/" },
  },
  {
    value: "webflow",
    label: "Webflow",
    before: "You need a paid Site plan or a paid Workspace, because Webflow keeps custom code for those. It takes about 3 minutes.",
    script: pageScript,
    steps: [
      { do: "Open your site's **Site settings**, then the **Custom code** tab." },
      { do: "Paste the script in the **Head code** box.", why: "This covers every page, including your CMS pages. If something is in there already, paste the script below it." },
      { do: "Press **Save changes**." },
      { do: "Publish your site, with your own domain ticked.", why: "Saving isn't enough here. Custom code only goes live when you publish." },
      { do: SEEN },
    ],
    stuck: [
      ["I can't paste anything in Custom code", "The site is probably on the free Starter plan. Add a Site plan and the box opens up."],
      ["Visits on my webflow.io address don't show up", "Only visits on the address you added here, and its subdomains, are counted. Open your own domain instead."],
    ],
    help: { label: "Webflow's guide", href: "https://help.webflow.com/hc/en-us/articles/33961357265299-Custom-code-in-head-and-body-tags" },
  },
  {
    value: "framer",
    label: "Framer",
    before: "You need to be able to edit and publish the project. It takes about 3 minutes.",
    script: pageScript,
    steps: [
      { do: "Open your project, then **Site Settings**, then **Code**." },
      { do: "Add a custom code entry, name it PulseARR and paste the script." },
      { do: "Set **Placement** to **Start of <head>**, **Pages** to **All** and **Run** to **Once**.", why: "Once is enough, because the script notices by itself when someone moves to another page." },
      { do: "Save, then press **Publish**.", why: "Framer doesn't run custom code in its preview, so you'll only see it work on the published site." },
      { do: SEEN },
    ],
    stuck: [["Visits on my framer.website address don't show up", "Only visits on the address you added here, and its subdomains, are counted. Open your own domain instead."]],
    help: { label: "Framer's guide", href: "https://www.framer.com/academy/lessons/custom-code" },
  },
  {
    value: "shopify",
    label: "Shopify",
    before: "You need permission to edit the theme's code. It takes about 5 minutes.",
    script: pageScript,
    steps: [
      { do: "In your Shopify admin, open **Online Store**, then **Themes**." },
      { do: "Press the three dots on your theme and choose **Duplicate**.", why: "This keeps a copy you can go back to if anything looks off." },
      { do: "Press the three dots on the theme your store uses now, and choose **Edit code**." },
      { do: "In the **layout** folder, open `theme.liquid`.", why: "It wraps every page of your store except the checkout." },
      { do: "Search for `</head>`, paste the script on a new line right above it, and press **Save**." },
      { do: SEEN },
    ],
    stuck: [
      ["It stopped after I changed themes", "The code lives inside the theme. After you switch themes, or update to a new version of one, add it again."],
      ["I see visitors but no sales", "PulseARR reads revenue from the Stripe account you connect. Orders paid through Shopify Payments aren't in that account, so they don't show up."],
    ],
    help: { label: "Shopify's guide", href: "https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/edit-theme-code" },
  },
  {
    value: "squarespace",
    label: "Squarespace",
    before: "You need the Core, Plus or Advanced plan, or an older plan that includes code injection. It takes about 3 minutes.",
    script: pageScript,
    steps: [
      { do: "Open the **Code Injection** panel.", why: "Squarespace has moved it a few times. Look in **Pages**, near the bottom, under **Custom Code**. In some accounts it's in **Settings**, under **Developer Tools** or **Advanced**." },
      { do: "Paste the script in the **Header** box.", why: "This puts it in the head of every page. If something is in there already, paste the script below it." },
      { do: "Press **Save**.", why: "It goes live right away, so there's nothing to publish." },
      { do: SEEN },
    ],
    stuck: [
      ["I can't find Code Injection", "Your plan may not include it. Squarespace's guide lists the plans that do, and has a button that opens the panel."],
      ["The checkout doesn't show up", "Squarespace doesn't run custom code on checkout pages. Every other page is counted."],
    ],
    help: { label: "Squarespace's guide", href: "https://support.squarespace.com/hc/en-us/articles/205815908-Using-code-injection" },
  },
  {
    value: "wix",
    label: "Wix",
    before: "Your site needs to be published on your own connected domain. It takes about 3 minutes.",
    script: pageScript,
    steps: [
      { do: "In your site's dashboard, open **Settings**. Under **Development & integrations**, press **Custom Code**." },
      { do: "Press **+ Add Custom Code** at the top right, and paste the script." },
      { do: "Name it PulseARR.", why: "That way you'll recognize it later." },
      { do: "Under **Add Code to Pages**, choose **All pages**, then load it once per visit.", why: "Once is enough, because the script notices by itself when someone moves to another page." },
      { do: "Under **Place Code in**, choose **Head**. Then press **Apply**." },
      { do: SEEN },
    ],
    stuck: [
      ["I can't add custom code", "Wix only allows it once the site is published and has a connected domain. Do that first, then come back."],
      ["It stopped after I changed my domain", "Wix deletes custom code when a site gets a different domain. Add your new domain in PulseARR, then add its script in Wix."],
    ],
    help: { label: "Wix's guide", href: "https://support.wix.com/en/article/wix-editor-embedding-custom-code-on-your-site" },
  },
  {
    value: "gtm",
    label: "Tag Manager",
    before: "You need to be able to publish the container. It takes about 5 minutes. If you can edit the website itself, that's the better place, because some ad blockers stop Tag Manager and everything in it.",
    script: tagManagerScript,
    steps: [
      { do: "Open your container in Google Tag Manager. Press **Tags**, then **New**, and name the tag PulseARR." },
      { do: "Press **Tag Configuration** and choose **Custom HTML**." },
      { do: "Paste the script in the HTML field.", why: "This version is made for Tag Manager, which removes your website's key from the usual one." },
      { do: "Press **Triggering** and choose **All Pages**.", why: "If your visitors are asked about cookies first, use the trigger your other analytics tags use." },
      { do: "Press **Save**, then **Submit**, then **Publish**.", why: "Until you publish, only you can see the tag, in Tag Manager's preview." },
      { do: "Open your website in a private window. Right-click, choose **Inspect**, open the **Network** tab and reload the page. Search for `pulse.js`.", why: "Tag Manager adds the script after the page opens, so it won't show in the page source." },
    ],
    stuck: [
      ["The tag fires but no visits arrive", "Check that you used the script from this page. The one for other websites loses its key in Tag Manager."],
      ["The names I send get lost", "Tag Manager loads the script a little later than your own code. If your site signs people in, put the script in the website itself."],
    ],
    help: { label: "Google's guide", href: "https://support.google.com/tagmanager/answer/6107167" },
  },
];
export const guideOf = (value: string | null): Guide => GUIDES.find((g) => g.value === value) ?? GUIDES[0]!;

/** What to look at when no visit has arrived, wherever the script went. */
export const noVisit = (domain: string): [string, string][] => [
  ["Did you publish?", "Saving the change usually isn't enough. Publish or deploy, then clear your website's cache if it has one."],
  ["Are you on the right address?", `Only visits on ${domain} and its subdomains are counted. Preview addresses and localhost are left out.`],
  ["Is an ad blocker on?", "It can hide your own visit. Try a private window, or your phone with Wi-Fi off."],
  ["Are you using a VPN or a remote computer?", "Visits from rented servers are usually bots, so they're left out until someone signs in. Try your normal connection."],
  ["Does your website ask about cookies?", "If you added the version that waits, nothing is counted until you accept the cookies."],
  ["Is the script really there?", "Right-click your live page and choose **View page source**, then search for `pulse.js`. If it's missing, the change hasn't reached your live website yet."],
];

// ---------- The AI agent ----------

/** The whole job as one prompt. It fits in both agents' links: 5,000 letters for Claude Code, and an address of 8,000 for Grok
 *  Build. */
export const agentPrompt = (o: Install & { domain: string }) => `Add PulseARR analytics to my website, ${o.domain}. It shows which visits turn into paying customers.

Look first, and tell me what you find:
- Every layout or template with its own <head>. Blogs, docs and the app are often separate.
- Whether the script is there already (search for pulse.js). If so, fix what's missing. Never add it twice.
- Where people sign up, sign in and sign out, where Stripe customers, subscriptions or Checkout sessions are created, any cookie banner, and any Content Security Policy.

1. The script, on every page
Put this in each shared <head>, right before </head>, exactly as written:

${pageScript({ ...o, wait: false })}

In JSX (Next.js: the root layout's <head>, or pages/_document), write it as plain tags:

${nextScript({ ...o, wait: false })}

Don't use next/script, and don't give any element id="pulsearr": both lose early calls. Page changes inside the app are counted by themselves.

${o.wait ? "My website asks before using cookies" : "If the site asks before using analytics cookies"}: add data-consent="wait" to the second tag, call pulsearr("consent") when the visitor accepts, and pulsearr("revoke") when they take it back.

2. Names, if people can sign in
In the browser, after sign-up and sign-in, and on page load for someone already signed in:

pulsearr("identify", { user_id: user.id, email: user.email, name: user.name })

user_id is the permanent id from the database. Call pulsearr("reset") on sign-out. Never send passwords, tokens or anything sensitive.

3. Stripe, if this code creates subscriptions
On the server, read the cookie pulsearr_visitor_id from the request. If it's there, add it to the metadata as pulsearr_visitor_id: for Checkout in subscription mode in subscription_data.metadata, otherwise on the subscription or customer. Keep the metadata that's there. A missing cookie must never stop a payment.

4. Content Security Policy, if there is one
Allow ${o.app} in script-src and connect-src, and the inline tag the way the site allows its others.

Rules
- Make the smallest change that works, in the project's own style. No new packages.
- Skip what this project doesn't have, and say so.
- Don't commit, push, deploy or publish until I say so.

Check your work
Run the build and the tests. Open a few different pages and confirm each has the script once. It sends nothing on localhost or in automated browsers, so seeing no requests there is right.

Then tell me which files you changed, which pages are covered, what you skipped and how to publish.`;

/** Links that open an agent with the prompt typed in. Nothing runs until the person sends it. */
export const agentLinks = (prompt: string): { name: string; label: string; href: string }[] => [
  { name: "Claude Code", label: "Open in Claude Code", href: `claude-cli://open?q=${encodeURIComponent(prompt)}` },
  { name: "Grok Build", label: "Open in Grok Build (Cursor)", href: `cursor://anysphere.cursor-deeplink/prompt?text=${encodeURIComponent(prompt)}` },
];
