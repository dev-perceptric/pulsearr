// The terms of service. `npm run homepage` turns them into site/terms/index.html (scripts/homepage.mjs).
//
// They describe the beta: the app has no way to charge anyone, so the page says so. Before billing ships, rewrite "The beta and
// what it costs" (renewals, canceling, refunds, failed payments) and tell people 30 days ahead, as this page promises.
// tests/terms.test.ts compares the limits and the free range below with the code.
import { bullets, docPage, type Section } from "./doc.ts";
import { CONTACT } from "./privacy.ts";
import { PRIVACY, TERMS } from "./shell.ts";

const ABOUT = "The agreement between you and Perceptric when you use PulseARR: what we both promise, what the beta costs, and how to leave.";
const UPDATED = "Dec 23, 2026";
const HELLO = "hello@perceptric.com";
const LEGAL = "legal@perceptric.com";
const mailTo = (address: string) => `<a href="mailto:${address}">${address}</a>`;

const SHORT = [
  "Your data belongs to you, and we only use it to run PulseARR.",
  "Nobody pays during the beta. We'll tell you at least 30 days before paid plans start.",
  "You look after your team's access, and you tell your website's visitors that you use PulseARR.",
  "You can stop whenever you like and delete your workspace yourself.",
];

const SECTIONS: readonly Section[] = [
  {
    id: "agreement",
    title: "Our agreement",
    body: `
<p>These terms are an agreement between you and Perceptric LLC, the company that makes PulseARR ("we" and "us" on this page). They cover the PulseARR app, the script you add to your website, our own website and the live demo.</p>
<p>You agree to them when you create an account or use PulseARR. If you're signing up for a company, you're agreeing for that company, so please make sure you're allowed to. You also need to be at least 16 and old enough to enter a contract where you live.</p>`,
  },
  {
    id: "service",
    title: "What PulseARR does",
    body: `
<p>PulseARR counts visits to your website, reads your billing history from Stripe, and matches the two. That way, you can see which channels bring in paying customers.</p>
<p>PulseARR is new and still changing, so features may be added, changed or removed. If we plan to remove something important, we'll tell you first whenever we can.</p>`,
  },
  {
    id: "cost",
    title: "The beta and what it costs",
    body: `
<p>PulseARR is in private beta. There's no way to pay for it yet, so nobody is charged, and you don't need a card to try it.</p>
<p>The <a href="/#pricing">prices on our homepage</a> are what we plan to charge after the beta, with a free plan for companies that make up to $20K in monthly recurring revenue (the subscription income you can expect each month). Before paid plans start, we'll email you at least 30 days ahead with the prices and the payment terms. You'll only pay if you choose a paid plan.</p>
<p>A beta can have rough edges. We test the numbers carefully, but you may still run into bugs or short outages, and we're grateful when you tell us about them.</p>`,
  },
  {
    id: "account",
    title: "Your account and your team",
    body: `
<p>Please sign up with an email address that's really yours, because that's where your sign-in codes go. Anyone who can open that inbox can open your account, so it helps to protect it with a strong password.</p>
<p>The person who creates a workspace owns it. Owners and admins choose who joins and can remove people, and everyone in a workspace can see its revenue and visitors. You're responsible for what your team does there, so it's a good idea to remove people when they leave your company.</p>
<p>If you think someone else got into your account, please write to ${mailTo(HELLO)} right away, so we can help you lock it.</p>`,
  },
  {
    id: "data",
    title: "Your data",
    body: `
<p>Everything you bring to PulseARR stays yours, including your Stripe records and your visitors' data. You let us store it, process it and show it to your team, because that's how PulseARR works, and we don't use it for anything else. We keep it confidential, and we don't sell it or use it to train AI models.</p>
<p>Our <a href="${PRIVACY}">privacy policy</a> explains what we collect, how long we keep it and who helps us handle it.</p>`,
  },
  {
    id: "website",
    title: "Your website and its visitors",
    body: `
<p>You decide which websites use our script and what they send us. Privacy laws call you the "controller" of your visitors' data and us the "processor," which means we handle it on your behalf. You agree to:</p>
${bullets([
  "Add the script only to websites you own or are allowed to manage",
  "Tell your visitors that you use PulseARR, usually in your own privacy policy",
  "Ask for their consent first where the law requires it. The script can wait for a yes, and the website setup in the app shows you how.",
  "Keep sensitive details out of what you send, such as passwords, card numbers and health information, since PulseARR isn't made to hold them",
])}
<p>The rules on consent can be tricky, since they depend on where your visitors live. If you're not sure, a local privacy lawyer can tell you what applies to you.</p>`,
  },
  {
    id: "stripe",
    title: "Connecting Stripe",
    body: `
<p>Please connect only Stripe accounts you're allowed to share. You give us permission to read that account's billing data and keep a copy of it up to date. Our access is read-only, so PulseARR can't move money or change anything in Stripe.</p>
<p>You can disconnect at any time in Settings, and we'll delete what we copied. Stripe is a separate company with its own terms, so we aren't responsible for outages or changes on its side.</p>`,
  },
  {
    id: "numbers",
    title: "How to use the numbers",
    body: `
<p>We work hard to get your numbers right, and our homepage explains <a href="/#count">how we count them</a>. They still depend on what Stripe and your website send us. For example, a visitor who blocks scripts won't be counted, and some customers can't be matched to a visit.</p>
<p>PulseARR is there to help you make everyday decisions. Please use your accounting records for taxes, audits and investor reports, and check anything important before you rely on it.</p>`,
  },
  {
    id: "rules",
    title: "Fair use",
    body: `
<p>To keep PulseARR safe and fast for everyone, please don't use it to:</p>
${bullets([
  "Break the law or ignore other people's rights, including their privacy",
  "Get into accounts, workspaces or systems that aren't yours",
  "Send harmful code or fake visits, or overload the service",
  "Resell PulseARR or offer a copy of it as your own, unless we've agreed in writing",
])}
<p>There are limits too. Today, a workspace can have 20 websites, and each website can send 50,000 events a day (most events are page views or actions you track). We don't count events above that, and Settings shows you when it happens. If you need more room, write to us and we'll see what we can do.</p>
<p>If you find a security problem, we'd love to hear about it. Please tell us privately at ${mailTo(HELLO)}, and give us time to fix it before you share it.</p>`,
  },
  {
    id: "ours",
    title: "What belongs to us",
    body: `
<p>PulseARR itself belongs to Perceptric, including its name, its design and its code. Some parts are open source, and those keep their own licenses. We give you the right to use PulseARR while these terms apply.</p>
<p>If you send us an idea, we may use it to improve PulseARR without owing you anything. We're thankful for every one.</p>`,
  },
  {
    id: "leaving",
    title: "Leaving PulseARR",
    body: `
<p>You can stop at any time, and you don't need to give a reason. The owner can delete a workspace in Settings, and we'll close your account if you write to ${mailTo(CONTACT)}. It helps to remove our script from your website too, so it stops sending visits.</p>
<p>We may pause or close an account that seriously breaks these terms. In most cases we'll write first and give you 14 days to put things right. We may act sooner if someone could get hurt, if the service is at risk, or if the law requires it.</p>
<p>If we ever end the beta or close PulseARR, we'll email you at least 30 days before. Whenever we're the ones who end things, you'll have 30 days to ask us for a copy of your data, unless the law stops us from giving it to you.</p>`,
  },
  {
    id: "promises",
    title: "What we can't promise",
    body: `
<p><strong>We provide PulseARR "as is" and "as available."</strong> That's a legal way of saying it comes without warranties (formal guarantees), whether they're written here or implied by law. This includes warranties of merchantability, fitness for a particular purpose and non-infringement.</p>
<p>We can't promise that PulseARR will always be up, that it will be free of mistakes, or that using it will grow your revenue. Some places don't allow limits like these, so parts of this section may not apply to you.</p>`,
  },
  {
    id: "liability",
    title: "If something goes wrong",
    body: `
<p>As far as the law allows, neither of us has to pay the other for indirect losses, such as lost profits, lost business or lost data.</p>
<p><strong>The most either of us can owe the other under these terms is $100, or what you paid us for PulseARR in the 12 months before the claim, whichever is more.</strong></p>
<p>These limits don't cover fraud, or anything else the law says can't be limited.</p>`,
  },
  {
    id: "law",
    title: "Law and disagreements",
    body: `
<p>If something is bothering you, please write to us first. Most problems can be sorted out by talking, so we both agree to try that for 30 days before going to court.</p>
<p>The laws of the State of Delaware in the United States apply to these terms, and any court case would take place in New Castle County, Delaware. If the law where you live gives you rights that a contract can't take away, you keep them.</p>`,
  },
  {
    id: "changes",
    title: "When these terms change",
    body: `
<p>We'll update this page as PulseARR grows, and the date at the top tells you when we last did. If a change matters to you, we'll email you at least 30 days before it starts. If you keep using PulseARR after that, the new terms apply, and if you don't agree with them, you can leave before then.</p>
<p>If a court finds that one part of these terms doesn't hold, the rest still does. These terms and the privacy policy are our whole agreement about PulseARR, unless we've both signed something else.</p>`,
  },
  {
    id: "contact",
    title: "Talk to us",
    body: `
<p>For questions about these terms or help with your account, write to ${mailTo(HELLO)}. Formal legal notices go to ${mailTo(LEGAL)}, or by mail to:</p>
<address>Perceptric LLC<br>16192 Coastal Highway<br>Lewes, DE 19958<br>United States</address>
<p>Thanks for reading this far, and for trying PulseARR while it's still young. We're glad you're here.</p>`,
  },
];

export const termsPage = (parts: { css: string }) =>
  docPage({
    name: "Terms of service",
    about: ABOUT,
    path: TERMS,
    lead: "Here's what you can expect from us when you use PulseARR, and what we ask of you in return.",
    updated: UPDATED,
    short: `${bullets(SHORT)}<p>This summary is here to help. The full terms below are the ones that count.</p>`,
    sections: SECTIONS,
    css: parts.css,
  });
