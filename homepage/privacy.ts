// The Privacy Policy. `npm run homepage` turns it into site/privacy/index.html (scripts/homepage.mjs). Formal legal voice (docs/brand.md, 15).
//
// It says what the product does today, so change it in the same pull request as the product. Check it before you:
//   turn on Google sign-in, PostHog or anything that calls a model (all three are off, so the page says so),
//   turn on plans or Companies (the page already describes both; docs/plans.md),
//   add an outside company that sees people's data, a cookie, or a new thing we store about someone,
//   change how long something is kept (prune_visits, take_rate, deploy/pulsearr-backup).
// The same facts are in the Data Processing Addendum in homepage/terms.ts. tests/privacy.test.ts compares the cookies and times
// below with the code that sets them.
import { docPage, table, type Section } from "./doc.ts";
import { PRIVACY, TERMS } from "./shell.ts";

const ABOUT = "How Perceptric LLC collects, uses, discloses, retains and protects personal data in connection with PulseARR, and the rights available to you.";
/** At least thirty days after the day the pages are published and the notice is sent (docs/plans.md, Turning it on). */
export const EFFECTIVE = "February 1, 2027";
export const CONTACT = "privacy@perceptric.com";
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;
const terms = `<a href="${TERMS}">Terms of Service</a>`;

/** The cookies public/js/pulse.js sets on a customer's website: name, purpose, duration. */
export const COOKIES: readonly (readonly [name: string, purpose: string, duration: string])[] = [
  ["pulsearr_visitor_id", "Stores a random identifier that recognizes a returning browser.", "One year from the most recent visit"],
  ["pulsearr_visit", "Stores an identifier for the current visit, its first page and its referring website.", "30 minutes from the most recent activity"],
  ["pulsearr_person", "Stores a short code derived from the user identifier supplied by the Customer, in order to distinguish between people who share a browser. Set only when a visitor is identified.", "One year"],
  ["pulsearr_consent", "Records that the visitor has given consent, where the Customer has configured the Script to require it.", "One year"],
  ["pulsearr_ignore", "Records that the person using the browser has chosen to be left out. While it is set, the Script transmits nothing and stores no other information.", "One year from the most recent visit"],
];

const PURPOSES = [
  ["Creating and administering accounts and workspaces, and providing the Service", "Account Data and Connection Data", "Performance of a contract (Article 6(1)(b))"],
  ["Administering subscriptions, collecting payment and preventing payment fraud", "Subscription Data and Account Data", "Performance of a contract (Article 6(1)(b))"],
  ["Maintaining accounting and tax records", "Subscription Data", "Legal obligation (Article 6(1)(c))"],
  ["Sending sign-in codes, invitations and service notices", "Account Data", "Performance of a contract (Article 6(1)(b))"],
  ["Administering the beta waitlist and sending communications about PulseARR", "Waitlist Data", "Consent (Article 6(1)(a)), which may be withdrawn at any time"],
  ["Securing the Service, preventing abuse and fraud, and diagnosing faults", "Account Data, Security Data and Waitlist Data", "Legitimate interests in operating a secure and reliable service (Article 6(1)(f))"],
  ["Responding to inquiries and requests", "Correspondence", "Legitimate interests in responding to those who contact us (Article 6(1)(f)), or legal obligation (Article 6(1)(c))"],
  ["Complying with law and establishing, exercising or defending legal claims", "Any of the above, as necessary", "Legal obligation (Article 6(1)(c)) or legitimate interests in protecting our legal rights (Article 6(1)(f))"],
] as const;

const PROVIDERS = [
  ["OVHcloud", "Hosting of the application, its database and pulsearr.com", "Canada"],
  ["Amazon Web Services", "Delivery of sign-in codes, invitations and other transactional email", "United States"],
  ["Stripe", "Processing of payments for our own plans. Receives the payment and billing details that a subscriber enters at checkout", "United States"],
  ["GetEmails, LLC, doing business as MoltSets", "Identification of the business associated with a Visitor's IP address, only where the Customer enables company identification", "United States"],
  ["Titan", "Hosting of our email accounts. Receives correspondence sent to us", "As determined by the provider"],
] as const;

const RETENTION = [
  ["Waitlist Data", "Until you request its removal"],
  ["Account Data and sign-in records", "Until you request the closure of your account"],
  ["Connection Data", "Until the connection is ended, or approximately 60 days after its most recent use"],
  ["Workspace information", "Until the workspace is deleted by its owner"],
  ["Billing records imported from Stripe", "Until the Customer disconnects the Stripe account or deletes the workspace"],
  ["Page views and events of visitors who have not been identified", "90 days"],
  ["Other records of visitors who have not been identified", "13 months from the most recent visit"],
  ["Page views and events of identified visitors and of paying customers", "13 months"],
  ["Profiles of identified visitors and of paying customers", "Until deleted by the Customer, or until the website or workspace is deleted"],
  ["Hashed IP addresses used for rate limiting", "Approximately one day"],
  ["Hashed IP addresses, and the business associated with each, used for company identification", "30 days"],
  ["The business associated with a Visitor", "For as long as the record of the Visitor"],
  ["Subscription Data", "Until the workspace is deleted, except for invoices and payment records held with Stripe, which are retained for as long as accounting and tax law requires"],
  ["Error logs", "Until overwritten in the ordinary course, as logs are limited to a fixed size"],
  ["Backup copies", "Up to approximately three months, after which they are deleted in the ordinary course"],
] as const;

const CALIFORNIA = [
  ["Identifiers", "Email address, IP address, user and visitor identifiers", "You, your teammates and your browser"],
  ["Commercial information", "Your subscription to PulseARR; and subscription, invoice and payment records processed on behalf of Customers", "You; and Stripe, at the Customer's direction"],
  ["Internet or other electronic network activity", "Pages viewed and the length of time for which each was visible, links to other websites selected, referring website, campaign parameters, device type, browser, operating system and browser language", "Your browser"],
  ["Geolocation data", "Country only", "Derived from your IP address"],
  ["Professional or employment-related information", "The business associated with the network from which a Visitor connects, where the Customer enables company identification", "MoltSets, at the Customer's direction"],
] as const;

const SECTIONS: readonly Section[] = [
  {
    key: "introduction",
    title: "Introduction and Scope",
    clauses: [
      { name: "Who we are", text: `PulseARR is a product of Perceptric LLC, a Delaware limited liability company ("Perceptric", "we", "us" or "our"). This Privacy Policy explains how we collect, use, disclose, retain and protect personal data, and describes the rights available to you.` },
      { name: "Scope", text: `This Privacy Policy applies to (a) pulsearr.com (the "Website"); (b) the application at app.pulsearr.com; (c) the tracking script that our customers install on their own websites (the "Script"); and (d) our related communications with you (together, the "Service").` },
      { name: "Definitions", text: `"Customer" means a business that uses the Service. "Visitor" means an individual who visits a Customer's website on which the Script is installed. "Personal data" means information relating to an identified or identifiable individual, and includes "personal information" as defined by applicable law. "GDPR" means Regulation (EU) 2016/679 and, where applicable, that regulation as it forms part of the law of the United Kingdom.` },
    ],
  },
  {
    key: "roles",
    title: "Our Role",
    clauses: [
      { name: "Controller", text: "We act as a controller of the personal data of Website visitors, waitlist registrants, account holders and persons who correspond with us." },
      { key: "processor", name: "Processor", text: `We act as a processor, on behalf of and under the instructions of the relevant Customer, in respect of billing records imported from the Customer's Stripe account and data collected from Visitors (together, "Customer Data"). The Customer is the controller of Customer Data and is responsible for its own privacy notice and for obtaining any consent required by law. Our processing of Customer Data is governed by the Data Processing Addendum in our ${terms}.` },
      { key: "customer-requests", name: "Requests concerning Customer Data", text: "If you are a Visitor to, or a customer of, a business that uses PulseARR, please direct any request concerning your personal data to that business. If you contact us directly, we will refer your request to the relevant Customer where we are able to identify it." },
    ],
  },
  {
    key: "collection",
    title: "Personal Data We Collect",
    clauses: [
      { name: "Waitlist Data", text: "When you register for the beta, we collect your email address, the date and source of your registration, and a salted cryptographic hash of your IP address, which we use to prevent abuse. We do not store the IP address itself with your registration." },
      { name: "Account Data", text: "When you create or use an account, we collect your email address, the workspaces to which you belong, your role in each workspace, and invitations sent or received. The Service uses one-time codes sent by email and does not require a password. Your email address and role are visible to other members of your workspace." },
      { name: "Connection Data", text: "When you connect an artificial intelligence application to a workspace, we store the name of the application and the address to which it returns you, the workspace that you selected, the time of the connection and of its most recent use, and cryptographic hashes of the access credentials issued to the application. We do not receive your conversations with the application. We receive only the requests that it sends to the Service." },
      { name: "Security Data", text: "When you sign in to or use the Service, we collect the time of sign-in, your IP address, information about your browser, hashed IP addresses used to limit the rate of requests, and logs of errors." },
      { name: "Subscription Data", text: "When a workspace subscribes to a paid plan, Stripe collects the payment and billing details on its own pages. We receive and store the plan, its price and billing period, the status of payment, and the identifiers that Stripe assigns to the subscription. We do not receive or store full payment card numbers." },
      { name: "Billing records", text: "When a Customer connects a Stripe account, we obtain, with read-only access, and store copies of:", items: ["customer records, including name, email address, telephone number and postal address where held in Stripe;", "subscriptions, products, prices and coupons;", "invoices, charges and refunds, which may include the brand, last four digits, expiry date and country of a payment card; and", "the name or email address of the Stripe account, and its currency."], after: "We do not receive or store full payment card numbers." },
      { key: "visitor-data", name: "Visitor data", text: "When a Visitor visits a Customer's website, the Script transmits to us:", items: ["the path of each page viewed, from which query strings are removed and in which email addresses and long tokens are redacted;", "the length of time, in seconds, for which each page was visible on the Visitor's screen;", "the referring website and any campaign parameters;", "the type of device, browser and operating system, and the preferred language of the browser;", "the address of each link to another website that the Visitor selects, from which query strings are removed and in which email addresses and long tokens are redacted;", "events that the Customer has chosen to record; and", "where the Customer chooses to identify the Visitor, a user identifier, name, email address and up to ten additional attributes selected by the Customer."], after: "We process the Visitor's IP address in transit to determine the Visitor's country and to detect automated traffic. This determination is made on our own servers. We do not store the IP address with the visit." },
      { key: "company-identification", name: "Company identification", text: "A Customer may enable a feature that identifies the business associated with the network from which a Visitor connects. Where the Customer has done so, we transmit the Visitor's IP address, and no other information about the Visitor, to our provider MoltSets, which returns the internet domain of the business, if any. We then store the business, its industry, size and location with the record of the Visitor. The feature identifies businesses and does not determine the name or identity of an individual. It is disabled by default. Once enabled, it does not apply to Visitors in the European Economic Area, the United Kingdom or Switzerland unless the Customer separately elects to include them, and it does not apply where the browser transmits a Global Privacy Control or Do Not Track signal." },
      { name: "Correspondence", text: "When you contact us, we collect your contact details and the content of your communication." },
      { name: "Whether you must provide personal data", text: "An email address is required to create an account or to join the waitlist. Without it, we are unable to provide the Service to you. All other personal data that you provide to us directly is voluntary." },
    ],
  },
  {
    key: "purposes",
    title: "Purposes and Legal Bases",
    clauses: [
      { name: "Our use of personal data", text: "Where we act as a controller, we process personal data for the purposes and on the legal bases set out below. References to Articles are to Articles of the GDPR.", table: table(["Purpose", "Personal data", "Legal basis"], PURPOSES) },
      { name: "Customer Data", text: "We process Customer Data solely to provide the Service to the relevant Customer, including by matching Visitors to that Customer's own Stripe records by checkout identifier or email address. We do not combine the data of one Customer with the data of another. The result of a network lookup, which consists of a salted cryptographic hash of an IP address and the domain of a business, may be reused for all Customers and does not indicate which website was visited." },
      { key: "restrictions", name: "Restrictions on our use", text: "We do not sell personal data, use it for advertising, or use it to train artificial intelligence models. We do not ourselves disclose personal data to providers of artificial intelligence models. A member of a workspace may choose to connect an artificial intelligence application to it, as described in [[ai-apps]]." },
      { name: "Automated decision-making", text: "We do not make decisions based solely on automated processing that produce legal effects concerning you or similarly significantly affect you." },
    ],
  },
  {
    key: "cookies",
    title: "Cookies and Similar Technologies",
    clauses: [
      { name: "The Website", text: "The Website does not set cookies and does not use third-party analytics or advertising technologies." },
      { name: "The application", text: "The application uses your browser's local storage to maintain your session, to remember the workspace you last opened and to store display preferences. When you connect a Stripe account, it sets one strictly necessary cookie, <code>pulsearr_stripe_state</code>, which protects the connection request against forgery and expires after 10 minutes." },
      { key: "script-cookies", name: "The Script", text: "The Script sets the following first-party cookies on the Customer's website:", table: table(["Cookie", "Purpose", "Duration"], COOKIES), after: "The Script also sets a temporary cookie to determine the domain on which cookies may be set, and removes it immediately." },
      { name: "Consent and control", text: "The Customer is responsible for determining whether consent is required before these cookies are set, and may configure the Script to operate only after consent is given. You may also delete or block cookies through your browser settings." },
      { name: "Browser signals", text: 'The Script does not otherwise respond to "Do Not Track" or similar browser signals. Where a browser transmits a "Do Not Track" or Global Privacy Control signal, we do not perform the company identification described in [[company-identification]].' },
    ],
  },
  {
    key: "disclosure",
    title: "Disclosure of Personal Data",
    clauses: [
      { key: "providers", name: "Service providers", text: "We disclose personal data to the following service providers, which process it on our behalf and only to the extent necessary to perform their functions:", table: table(["Provider", "Function", "Location"], PROVIDERS) },
      { name: "Stripe as a source", text: "Stripe provides billing records to us at the Customer's direction. Stripe's processing of personal data is governed by its own agreements and privacy policy." },
      { name: "Within a workspace", text: "Customer Data is accessible to the members of the workspace to which it belongs." },
      { key: "ai-apps", name: "Artificial intelligence applications that you connect", text: "A member of a workspace may connect a third-party application, such as an artificial intelligence assistant, through our Model Context Protocol server. We then disclose Customer Data from the selected workspace to that application in response to its requests. This may include the names, email addresses, website activity and subscription amounts of Visitors and of the Customer's own customers. It does not include the business identified under [[company-identification]]. Access is read-only, is limited to one workspace and requires the approval of the member. The provider of the application processes the data under its own terms and privacy policy, and is not our service provider. A connection may be ended at any time in the settings of the Service, after which the application can obtain no further data." },
      { name: "Legal requirements", text: "We may disclose personal data where we believe in good faith that disclosure is required by law, regulation or legal process, or is necessary to protect the rights, property or safety of Perceptric, our Customers or others." },
      { name: "Business transfers", text: "We may disclose or transfer personal data in connection with a merger, acquisition, financing, reorganization or sale of all or part of our business, subject to the commitments made in this Privacy Policy." },
      { name: "Professional advisers", text: "We may disclose personal data to our lawyers, accountants, auditors and insurers where necessary, subject to obligations of confidentiality." },
    ],
  },
  {
    key: "transfers",
    title: "International Transfers",
    clauses: [
      { name: "Locations", text: "We are established in the United States, and the Service is hosted in Canada. Personal data may therefore be processed outside your country of residence, in countries whose data protection laws may differ from those of your own." },
      { name: "Safeguards", text: "Where the GDPR or the law of the United Kingdom or Switzerland restricts a transfer of personal data, we rely on an adequacy decision, on the Standard Contractual Clauses approved by the European Commission together with the corresponding United Kingdom and Swiss instruments, or on another transfer mechanism recognized by law. You may request further information about these safeguards by contacting us." },
    ],
  },
  {
    key: "retention",
    title: "Retention",
    clauses: [
      { name: "Retention periods", text: "We retain personal data for the periods set out below:", table: table(["Personal data", "Retention period"], RETENTION) },
      { name: "Exceptions", text: "We may retain personal data for longer where necessary to comply with a legal obligation, resolve a dispute or enforce our agreements." },
    ],
  },
  {
    key: "security",
    title: "Security",
    clauses: [
      { name: "Measures", text: "We maintain technical and organizational measures designed to protect personal data, including encryption in transit, AES-256 encryption of Stripe access credentials, and database-level access controls that restrict each user to the workspaces of which that user is a member." },
      { name: "Limitations", text: "No method of transmission or storage is completely secure, and we cannot guarantee absolute security." },
      { name: "Incidents", text: "In the event of a personal data breach, we will notify affected Customers, individuals and supervisory authorities as required by applicable law." },
    ],
  },
  {
    key: "rights",
    title: "Your Rights",
    clauses: [
      { name: "Rights", text: "Subject to applicable law, you may have the right to:", items: ["obtain confirmation of whether we process your personal data, and access to that data;", "have inaccurate personal data corrected;", "have your personal data erased;", "restrict or object to our processing of your personal data;", "receive your personal data in a portable format; and", "withdraw your consent at any time, without affecting the lawfulness of processing carried out before its withdrawal."] },
      { key: "exercise", name: "Exercising your rights", text: `To exercise any of these rights, or to close your account, contact ${mail} from the email address to which your request relates. We may request information necessary to verify your identity. We will respond within thirty (30) days, or within any shorter period required by law, and will inform you if applicable law permits and we require an extension.` },
      { name: "Controls in the Service", text: "The owner of a workspace may delete the workspace. Owners and administrators may delete individual Visitors and websites and may disconnect Stripe accounts. Deletion takes effect immediately, except for backup copies, which are retained as described in [[retention]]. The deletion of a Visitor does not delete the corresponding Stripe records, which are retained until the Stripe account is disconnected." },
      { name: "Complaints", text: "You have the right to lodge a complaint with the data protection supervisory authority in your place of residence, your place of work or the place of an alleged infringement. We encourage you to contact us first so that we may address your concern." },
    ],
  },
  {
    key: "us-states",
    title: "Additional Information for United States Residents",
    clauses: [
      { name: "Categories of personal information", text: "In the preceding twelve (12) months, we have collected the following categories of personal information, as defined by the California Consumer Privacy Act of 2018, as amended (the \"CCPA\"):", table: table(["Category", "Examples", "Source"], CALIFORNIA), after: "We use and disclose each category for the business purposes described in [[purposes]] and [[disclosure]], and retain it as described in [[retention]]." },
      { name: "No sale or sharing", text: "We do not sell personal information or share it for cross-context behavioral advertising, and have not done so in the preceding twelve (12) months. We do not use or disclose sensitive personal information for the purpose of inferring characteristics about individuals." },
      { name: "State privacy rights", text: "Depending on your state of residence, you may have the right to know, access, correct, delete and obtain a copy of your personal information, and to appeal a decision concerning your request. You may exercise these rights as described in [[exercise]]. You may use an authorized agent, from whom we may require proof of authorization. We will not discriminate against you for exercising your rights." },
    ],
  },
  {
    key: "minors",
    title: "Children",
    clauses: [{ name: "No use by minors", text: `The Service is intended for businesses and is not directed to individuals under the age of eighteen (18). We do not knowingly collect personal data directly from children. If you believe that a child has provided personal data to us, please contact ${mail} and we will delete it.` }],
  },
  {
    key: "changes",
    title: "Changes to This Privacy Policy",
    clauses: [{ name: "Amendments", text: "We may amend this Privacy Policy from time to time. The effective date above indicates the current version. We will notify account holders by email before any material change takes effect, and will obtain consent where required by law." }],
  },
  {
    key: "contact",
    title: "Contact Information",
    clauses: [{ name: "Inquiries", text: `Questions, requests and complaints concerning this Privacy Policy or our handling of personal data should be directed to ${mail}, or by mail to Perceptric LLC, 16192 Coastal Highway, Lewes, Delaware 19958, United States.` }],
  },
];

export const privacyPage = (parts: { css: string }) => docPage({ name: "Privacy Policy", about: ABOUT, path: PRIVACY, effective: EFFECTIVE, sections: SECTIONS, css: parts.css });
