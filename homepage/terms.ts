// The Terms of Service and the Data Processing Addendum. `npm run homepage` turns them into site/terms/index.html (scripts/homepage.mjs).
// Formal legal voice (docs/brand.md, 15), with the same Delaware clauses, notice periods and contacts as Perceptric's own terms.
//
// They describe the two plans (docs/plans.md), so publish them together with the pricing page, thirty days or more before plans and Companies
// are turned on, and email every account holder the same day: the terms before these promise that notice. A new outside company that handles
// customers' data goes in Annex C, also with thirty days' notice. tests/terms.test.ts compares the limits and the prices with the code.
import { docPage, table, type Section } from "./doc.ts";
import { CONTACT, EFFECTIVE } from "./privacy.ts";
import { PRICING, PRIVACY, TERMS } from "./shell.ts";
import { FREE_EVENTS, TRIAL_DAYS } from "../src/lib/plans.ts";

const ABOUT = "The Terms of Service and Data Processing Addendum that govern access to and use of PulseARR, a product of Perceptric LLC.";
const mailTo = (address: string) => `<a href="mailto:${address}">${address}</a>`;
const hello = mailTo("hello@perceptric.com");
const legal = mailTo("legal@perceptric.com");
const privacyMail = mailTo(CONTACT);
const policy = `<a href="${PRIVACY}">Privacy Policy</a>`;

const DEFINITIONS = [
  ['"Customer Data"', "All data submitted to or collected by the Service on your behalf, including Stripe Data and Visitor Data."],
  ['"Documentation"', "The instructions for the Service that Perceptric makes available within the Service or on the Website."],
  ['"Script"', "The JavaScript code that Perceptric makes available for installation on Your Websites."],
  ['"Service"', "The PulseARR application at app.pulsearr.com, the Script, the Website, the public demonstration and the Documentation."],
  ['"Stripe Data"', "The billing records that the Service obtains from a Stripe account you connect."],
  ['"User"', "Any individual who accesses the Service through your workspace or at your invitation."],
  ['"Visitor"', "Any individual who visits Your Websites."],
  ['"Visitor Data"', "The data that the Script collects from Visitors or that you transmit to the Service concerning them."],
  ['"Website"', "pulsearr.com."],
  ['"Your Websites"', "The websites on which you install the Script."],
] as const;

const CONTACTS = [
  ["General inquiries and support", hello],
  ["Security matters", hello],
  ["Privacy and data subject requests", privacyMail],
  ["Legal notices", legal],
  ["Postal address", "Perceptric LLC, 16192 Coastal Highway, Lewes, Delaware 19958, United States"],
] as const;

const PROCESSING = [
  ["Subject matter and purpose", "Provision of the Service, including website analytics, subscription revenue reporting and the attribution of revenue to its source"],
  ["Nature of processing", "Collection, storage, organization, matching, analysis, display and deletion"],
  ["Duration", "The term of these Terms and the retention periods stated in the Privacy Policy"],
  ["Data subjects", "Visitors to Customer's websites, Customer's own customers and Customer's personnel"],
  ["Categories of Personal Data", "Identifiers and contact details; subscription, invoice and payment records, which may include the brand, last four digits, expiry date and country of a payment card; pages viewed and the length of time for which each was visible, links to other websites selected, browser language, referring website, campaign parameters, events, country, device, browser and operating system; the network address of a Visitor, processed transiently; the business associated with that network, where Customer enables Company Identification; and attributes selected by Customer"],
  ["Special categories of data", "None. Customer shall not submit such data"],
  ["Frequency of transfer", "Continuous"],
] as const;

const SECURITY = [
  ["Encryption", "Encryption in transit using TLS. AES-256 encryption of Stripe access credentials before storage"],
  ["Access control", "Database-level controls that restrict each user to the workspaces of which that user is a member. Owner, administrator and member roles"],
  ["Authentication", "Single-use codes sent by email. No passwords are stored"],
  ["Data minimization", "Read-only access to Stripe. No storage of Visitors' IP addresses with visits. Company Identification disabled by default. Removal of query strings, and redaction of email addresses and long tokens, from page paths"],
  ["Resilience and integrity", "Database backups. Rate limiting. Automated testing of changes before release"],
  ["Deletion", "Controls that allow Customer to delete Visitors, websites, Stripe connections and workspaces. Automatic deletion upon expiry of the applicable retention period"],
] as const;

const SUBPROCESSORS = [
  ["OVHcloud", "Hosting of the application and its database", "Canada"],
  ["Amazon Web Services", "Delivery of transactional email to Users", "United States"],
  ["GetEmails, LLC, doing business as MoltSets", "Identification of the business associated with a Visitor's network address, only where Customer enables Company Identification", "United States"],
] as const;

const SECTIONS: readonly Section[] = [
  {
    key: "acceptance",
    title: "Acceptance of Terms",
    clauses: [
      { name: "Parties", text: `These Terms of Service (these "Terms") constitute a legally binding agreement between you and Perceptric LLC, a Delaware limited liability company with its registered address at 16192 Coastal Highway, Lewes, Delaware 19958, United States ("Perceptric", "we", "us" or "our").` },
      { name: "Scope", text: "These Terms govern your access to and use of the Service." },
      { name: "Acceptance", text: "By creating an account, installing the Script or otherwise accessing or using the Service, you acknowledge that you have read, understood and agree to be bound by these Terms. If you do not agree to these Terms, you must not access or use the Service." },
      { name: "Authority", text: `If you accept these Terms on behalf of a company or other legal entity, you represent and warrant that you have full authority to bind that entity, in which case "you" and "your" refer to that entity.` },
      { name: "Incorporated terms", text: `The Data Processing Addendum in [[dpa]] forms part of these Terms. In the event of a conflict concerning the processing of personal data, [[dpa]] prevails over the remainder of these Terms. Our ${policy} describes how we handle personal data.` },
    ],
  },
  {
    key: "definitions",
    title: "Definitions and Interpretation",
    clauses: [
      { name: "Definitions", text: "Capitalized terms have the meanings set out below or where they first appear.", table: table(["Term", "Meaning"], DEFINITIONS) },
      { name: "Interpretation", text: `Headings are for convenience only and do not affect interpretation. The words "including" and "includes" mean "including without limitation". References to "days" are to calendar days unless "business days" is specified. "Business days" means Monday through Friday, excluding United States federal holidays.` },
    ],
  },
  {
    key: "accounts",
    title: "Eligibility and Accounts",
    clauses: [
      { name: "Business use only", text: "The Service is offered exclusively to businesses. You represent that you are at least eighteen (18) years of age and that you are using the Service for business or professional purposes and not for personal, family or household purposes." },
      { name: "Accurate information", text: "You shall provide accurate account information, including an email address that you control, and shall keep that information current." },
      { name: "Workspaces and Users", text: "The individual who creates a workspace is its owner. Owners and administrators may invite and remove Users. All Users of a workspace may access its Customer Data. You are responsible for all acts and omissions of your Users and for all activity conducted under their accounts, and shall promptly remove any User who is no longer authorized to act on your behalf." },
      { name: "Account security", text: `The Service authenticates Users by means of single-use codes sent by email. You shall maintain the security of each email account used to access the Service, shall not disclose any sign-in code, and shall notify us without delay at ${hello} upon becoming aware of any actual or suspected unauthorized access.` },
    ],
  },
  {
    key: "service",
    title: "The Service",
    clauses: [
      { name: "Right to use", text: "Subject to these Terms, Perceptric grants you a limited, non-exclusive, non-transferable, non-sublicensable and revocable right, during the term of these Terms, to access and use the Service and to install the Script on Your Websites, in each case for your internal business purposes." },
      { key: "limits", name: "Usage limits", text: "Each workspace may register up to twenty (20) websites, or one (1) website on the Free Plan. Each website may transmit up to 50,000 events per day or, if greater, one quarter of the monthly event allowance of your plan per day. Events that exceed this daily limit are not recorded, and the Service indicates when the limit has been reached. We may apply further technical limits that are reasonably necessary to protect the Service." },
      { name: "Changes to the Service", text: "We may modify, add or discontinue features of the Service at any time, provided that we do not materially reduce the core functionality of a paid plan during a period for which you have paid. We will use reasonable efforts to give prior notice of the discontinuation of any material feature." },
      { name: "Availability", text: "We use commercially reasonable efforts to make the Service available, but do not warrant any particular level of availability. The Service may be unavailable from time to time for maintenance, updates or reasons beyond our reasonable control." },
      { name: "Demonstration", text: "The public demonstration contains fictitious data and is provided for evaluation purposes only." },
    ],
  },
  {
    key: "fees",
    title: "Plans, Fees and Payment",
    clauses: [
      { name: "Plans", text: `The Service is offered under the plans, monthly event allowances and fees published on the <a href="${PRICING}">pricing page</a> of the Website. An "event" is a page view, a goal or an identification of a signed-in Visitor. Fees are stated in United States dollars.` },
      { key: "free", name: "Free plan", text: `Each workspace may use the Service free of charge, without a payment card and without a time limit, until it has recorded ${FREE_EVENTS.toLocaleString("en-US")} events in total (the "Free Plan"). The Free Plan covers one website and does not include the identification of companies. Events recorded before fees apply to the Service are not counted. A workspace created before fees apply also receives ${TRIAL_DAYS} days of full access from the date on which it is first opened after they apply. When the Free Plan is used up and any such period has ended, access to the Service, other than its settings, is suspended until you select a paid plan. You will not be charged unless you affirmatively select a paid plan.` },
      { key: "renewal", name: "Billing and renewal", text: "Fees are payable in advance, monthly or annually according to your selection. Your subscription renews automatically for successive periods of the same length, and you authorize us to charge your payment method at the start of each period, until the subscription is canceled in accordance with [[cancellation]]." },
      { name: "Payment processing", text: "Payments are processed by Stripe, subject to Stripe's own terms. We do not receive or store full payment card numbers." },
      { name: "Usage above your allowance", text: "If your events exceed the monthly allowance of your plan, we will continue to record them, subject to [[limits]], and will notify you by email. No additional fee is charged unless you select a larger plan. Once the monthly number of companies included in your plan has been identified, no further companies are identified until the next calendar month, determined in Coordinated Universal Time." },
      { name: "Changes of plan", text: "You may change your plan or billing period at any time within the Service. A change takes effect immediately. Fees are adjusted in proportion to the time remaining in the current period, and any resulting credit is applied to future fees." },
      { key: "cancellation", name: "Cancellation", text: "You may cancel your subscription at any time within the Service. Cancellation takes effect at the end of the period for which you have paid, and you retain access to the Service until then." },
      { key: "refunds", name: "Refunds", text: "If you request a refund within fourteen (14) days after the first payment for your workspace, we will refund that payment in full. If we terminate these Terms or discontinue the Service under [[convenience]], we will refund prepaid fees for the period after termination. Fees are otherwise non-refundable, except where applicable law requires a refund." },
      { name: "Taxes", text: "Fees do not include taxes. You are responsible for all sales, use, value added and similar taxes applicable to your purchase, other than taxes on our income." },
      { name: "Failed payments", text: "If a payment fails, we will notify you and may attempt the charge again. If the amount remains unpaid after those attempts, we may suspend access to the Service until it is paid." },
      { name: "Changes to fees", text: "We may change our fees upon not less than thirty (30) days' prior notice. A change applies from your first renewal after the notice period, and you may cancel before then." },
    ],
  },
  {
    key: "customer-data",
    title: "Customer Data",
    clauses: [
      { name: "Ownership", text: "As between the parties, you retain all right, title and interest in and to Customer Data." },
      { name: "License to Perceptric", text: "You grant Perceptric a non-exclusive, worldwide, royalty-free license to host, copy, process, transmit and display Customer Data during the term of these Terms, solely as necessary to provide, secure and support the Service or as required by law." },
      { name: "Restrictions on our use", text: "We shall not sell Customer Data, use it for advertising, or use it to train artificial intelligence models." },
      { name: "Your responsibilities", text: "You are solely responsible for the accuracy, quality and legality of Customer Data and of the means by which you acquired it, and represent and warrant that you have all rights, consents and legal bases necessary to provide it to the Service." },
      { name: "Deletion", text: "You may delete Customer Data using the controls in the Service. Deleted Customer Data may persist in backup copies for the period stated in the Privacy Policy." },
    ],
  },
  {
    key: "script",
    title: "The Script and Visitor Data",
    clauses: [
      { name: "Your obligations", text: "You shall:", items: ["install the Script only on websites that you own or are authorized to manage;", "provide Visitors with a clear and accurate privacy notice that discloses your use of the Service and of cookies;", "where required by applicable law, obtain Visitors' valid consent before the Script operates, and honor its refusal or withdrawal; and", "comply with all laws applicable to your collection and use of Visitor Data."] },
      { name: "Consent configuration", text: "The Script can be configured to operate only after consent is given, as described in the Documentation. You are solely responsible for determining whether consent is required and for configuring the Script accordingly." },
      { key: "prohibited-data", name: "Prohibited data", text: "You shall not transmit to the Service, whether through the Script or otherwise:", items: ["passwords or other authentication credentials;", "full payment card or financial account numbers;", "government-issued identification numbers;", "health information, or any other special category of personal data under applicable law; or", "personal data of any individual whom you know to be a child."] },
    ],
  },
  {
    key: "companies",
    title: "Company Identification",
    clauses: [
      { name: "Description", text: `Plans that include Companies allow you to identify the business associated with the network from which a Visitor connects ("Company Identification"). Company Identification does not determine the name or identity of an individual Visitor. Information about businesses that the Service presents in this way is "Company Data".` },
      { name: "Your election", text: "Company Identification is disabled until an owner or administrator of your workspace enables it. When enabled, it does not apply to Visitors located in the European Economic Area, the United Kingdom or Switzerland unless you separately elect to include them. It does not apply to a Visitor whose browser transmits a Global Privacy Control or Do Not Track signal." },
      { name: "Your obligations", text: "Before enabling Company Identification, you shall disclose it in your privacy notice and shall establish a legal basis for it, including Visitors' valid consent where applicable law requires consent." },
      { name: "Restrictions", text: "Company Data is licensed to us by third parties. You may use it within the Service for your own internal business purposes. You shall not:", items: ["extract Company Data in bulk or by automated means;", "sell, license, publish or otherwise distribute Company Data;", "use Company Data to create or enhance a competing product or database; or", "use Company Data to determine any individual's eligibility for credit, insurance, employment, housing or any similar purpose."] },
      { name: "Accuracy", text: "Company Data and lead scores are estimates. A business will not be identified for every Visitor, and an identification may be incorrect. [[as-is]] applies to Company Data." },
    ],
  },
  {
    key: "third-party",
    title: "Stripe and Other Third-Party Services",
    clauses: [
      { name: "Authorization", text: "By connecting a Stripe account, you represent that you are authorized to do so, and you authorize us to obtain, store and process the Stripe Data of that account on a continuing basis. Our access to your Stripe account is read-only." },
      { name: "Disconnection", text: "You may disconnect a Stripe account at any time, whereupon the associated access credentials and Stripe Data are deleted from the Service, subject to retention in backup copies." },
      { name: "Third-party terms", text: "Your use of Stripe and of any other third-party service is governed solely by your agreement with its provider. We do not control, and are not responsible for, any third-party service, including its availability, accuracy or any change to it." },
    ],
  },
  {
    key: "acceptable-use",
    title: "Acceptable Use",
    clauses: [
      { name: "Prohibited conduct", text: "You and your Users shall not:", items: ["use the Service in violation of applicable law or of the rights of any person;", "access or attempt to access any account, workspace, data or system without authorization;", "interfere with, disrupt or impose an unreasonable load on the Service, or circumvent any usage limit or security measure;", "transmit any malicious code, or any fabricated or misleading traffic or events;", "copy, sell, resell, rent, lease, sublicense or distribute the Service;", "decompile or reverse engineer the Service, except to the extent that applicable law or an applicable open-source license permits;", "access or use the Service to develop a competing product or service; or", "use the Service to identify any individual in violation of that individual's privacy rights."] },
      { name: "Security research", text: `You shall not test the security of the Service without our prior written consent. If you discover a vulnerability, you shall report it promptly to ${hello} and shall not disclose it publicly until we have had a reasonable opportunity to remedy it.` },
    ],
  },
  {
    key: "ip",
    title: "Intellectual Property",
    clauses: [
      { name: "Ownership", text: "As between the parties, Perceptric retains all right, title and interest in and to the Service, including all software, designs, text, trademarks and other intellectual property. No rights are granted except as expressly stated in these Terms." },
      { name: "Open-source components", text: "The Service includes components licensed under open-source licenses. Those licenses govern your use of the relevant components to the extent that they conflict with these Terms." },
      { name: "Feedback", text: "If you provide suggestions or other feedback concerning the Service, you grant Perceptric a perpetual, irrevocable, worldwide, royalty-free license to use it without restriction or compensation." },
    ],
  },
  {
    key: "confidentiality",
    title: "Confidentiality",
    clauses: [
      { name: "Definition", text: `"Confidential Information" means non-public information disclosed by one party (the "Disclosing Party") to the other (the "Receiving Party") that a reasonable person would understand to be confidential. Customer Data is your Confidential Information.` },
      { name: "Obligations", text: "The Receiving Party shall use the Disclosing Party's Confidential Information solely to perform its obligations or exercise its rights under these Terms, shall protect it with at least reasonable care, and shall disclose it only to personnel, contractors and professional advisers who need to know it and who are bound by appropriate obligations of confidentiality." },
      { name: "Exclusions", text: "Confidential Information does not include information that (a) is or becomes publicly available through no fault of the Receiving Party; (b) was lawfully known to the Receiving Party before disclosure; (c) is lawfully received from a third party without restriction; or (d) is independently developed without use of the Disclosing Party's Confidential Information." },
      { name: "Compelled disclosure", text: "The Receiving Party may disclose Confidential Information to the extent required by law or court order, provided that, where legally permitted, it gives the Disclosing Party prior notice and reasonable assistance in seeking protective treatment." },
      { name: "Duration", text: "The obligations in this [[confidentiality]] continue for three (3) years after termination of these Terms and, with respect to Customer Data, credentials and trade secrets, for so long as such information remains confidential." },
    ],
  },
  {
    key: "disclaimers",
    title: "Disclaimers",
    clauses: [
      { key: "as-is", name: "No warranties", text: 'THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE". TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, PERCEPTRIC DISCLAIMS ALL WARRANTIES, WHETHER EXPRESS, IMPLIED OR STATUTORY, INCLUDING ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE AND NON-INFRINGEMENT, AND ANY WARRANTY THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE OR SECURE.' },
      { name: "Accuracy of metrics", text: "Metrics, matches and attributions presented by the Service are derived from Stripe Data, Visitor Data and the calculation methods described in the Documentation. They may be incomplete or inaccurate, including where the Script is blocked, consent is withheld, or a customer cannot be matched to a visit. You are responsible for verifying any metric before relying on it." },
      { name: "No professional advice", text: "The Service does not provide accounting, tax, financial, investment or legal advice, and is not a substitute for your books and records. Metrics presented by the Service are not prepared in accordance with generally accepted accounting principles." },
    ],
  },
  {
    key: "liability",
    title: "Limitation of Liability",
    clauses: [
      { key: "damages", name: "Exclusion of damages", text: "TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, NEITHER PARTY SHALL BE LIABLE TO THE OTHER FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY OR PUNITIVE DAMAGES, OR FOR ANY LOSS OF PROFITS, REVENUE, DATA, GOODWILL OR BUSINESS OPPORTUNITY, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES." },
      { key: "cap", name: "Liability cap", text: "TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, EACH PARTY'S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATING TO THESE TERMS OR THE SERVICE, WHETHER IN CONTRACT, TORT (INCLUDING NEGLIGENCE), STRICT LIABILITY OR OTHERWISE, SHALL NOT EXCEED THE GREATER OF (A) THE FEES PAID BY YOU TO PERCEPTRIC FOR THE SERVICE DURING THE TWELVE (12) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO THE CLAIM AND (B) ONE HUNDRED UNITED STATES DOLLARS (US$100)." },
      { name: "Exceptions", text: "The limitations and exclusions in [[damages]] and [[cap]] do not apply to:", items: ["your obligation to pay fees;", "your obligations under [[indemnification]];", "either party's infringement or misappropriation of the other party's intellectual property;", "liability arising from fraud, gross negligence or willful misconduct; or", "any liability that cannot be limited or excluded under applicable law."] },
      { name: "Allocation of risk", text: "The parties acknowledge that this [[liability]] reflects a reasonable allocation of risk, including in view of the fees payable for the Service, and is an essential basis of the bargain between them." },
    ],
  },
  {
    key: "indemnification",
    title: "Indemnification",
    clauses: [
      { name: "By you", text: "You shall indemnify, defend and hold harmless Perceptric and its members, managers, officers, employees, contractors, affiliates and agents from and against all third-party claims, demands, actions, liabilities, damages, losses and expenses, including reasonable attorneys' fees, arising out of or relating to:", items: ["Customer Data, including any allegation that its collection or use through the Service in accordance with these Terms violates applicable law or the rights of any person;", "Your Websites, products, services or business operations;", "your breach of [[script]], [[companies]] or [[acceptable-use]]; or", "your violation of applicable law."] },
      { name: "Procedure", text: "Perceptric shall (a) give you prompt written notice of the claim, provided that any delay relieves you of your obligations only to the extent that you are prejudiced by it; (b) grant you control of the defense and settlement of the claim; and (c) provide reasonable cooperation at your expense. You shall not enter into any settlement that admits fault on behalf of, or imposes any obligation on, Perceptric without its prior written consent." },
    ],
  },
  {
    key: "termination",
    title: "Term, Suspension and Termination",
    clauses: [
      { name: "Term", text: "These Terms take effect when you first accept them and continue until terminated in accordance with this [[termination]]." },
      { name: "Termination by you", text: `You may terminate these Terms at any time by canceling any subscription, removing the Script from Your Websites, deleting your workspace and requesting the closure of your account at ${privacyMail}.` },
      { name: "Termination for cause", text: "Either party may terminate these Terms by written notice if the other party commits a material breach and fails to cure it within fifteen (15) days after receipt of written notice specifying the breach in reasonable detail." },
      { key: "convenience", name: "Termination for convenience", text: "Perceptric may terminate these Terms or discontinue the Service for any reason upon not less than thirty (30) days' prior notice." },
      { name: "Suspension", text: "We may suspend access to the Service, in whole or in part and with immediate effect, if we reasonably believe that you or your Users have breached [[script]], [[companies]] or [[acceptable-use]], that suspension is necessary to address a security threat or to prevent harm to the Service or to others, or that suspension is required by law. We will notify you of the grounds for suspension where legally permitted, and will restore access once the matter has been resolved." },
      { name: "Effect of termination", text: "Upon termination, your right to use the Service ceases, any subscription ends and you shall remove the Script from Your Websites. Where Perceptric terminates these Terms, you may request a copy of your Customer Data within thirty (30) days after the effective date of termination, except to the extent prohibited by law. We will thereafter delete Customer Data in accordance with [[dpa]]." },
      { name: "Survival", text: "[[companies]], [[ip]], [[confidentiality]], [[disclaimers]], [[liability]], [[indemnification]], [[disputes]] and [[general]], together with this clause and any other provision that by its nature is intended to survive, shall survive termination of these Terms." },
    ],
  },
  {
    key: "disputes",
    title: "Governing Law and Dispute Resolution",
    clauses: [
      { key: "informal", name: "Informal resolution", text: `Before commencing any formal proceeding, the party raising a dispute shall give written notice to the other describing the dispute and the relief sought (in the case of notice to Perceptric, to ${legal}). The parties shall attempt in good faith to resolve the dispute within thirty (30) days after such notice.` },
      { name: "Governing law", text: "These Terms and any dispute arising out of or relating to them shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict of laws principles. The United Nations Convention on Contracts for the International Sale of Goods shall not apply." },
      { key: "courts", name: "Exclusive jurisdiction", text: "Any dispute not resolved under [[informal]] shall be brought exclusively in the state or federal courts sitting in New Castle County, Delaware. Each party irrevocably submits to the jurisdiction of such courts and waives any objection based on inconvenient forum." },
      { name: "Waiver of jury trial", text: "TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, EACH PARTY IRREVOCABLY WAIVES ANY RIGHT TO A TRIAL BY JURY IN ANY ACTION ARISING OUT OF OR RELATING TO THESE TERMS OR THE SERVICE." },
      { name: "No class actions", text: "Each party may bring claims against the other only in its individual capacity, and not as a plaintiff or class member in any purported class, collective or representative proceeding." },
      { name: "Injunctive relief and small claims", text: "Notwithstanding [[informal]] and [[courts]], either party may seek injunctive relief in any court of competent jurisdiction to protect its intellectual property or Confidential Information, and may bring a qualifying claim in a small claims court of competent jurisdiction." },
      { name: "Attorneys' fees", text: "In any action arising out of or relating to these Terms or the Service, the prevailing party shall be entitled to recover its reasonable attorneys' fees and costs." },
      { name: "Limitation period", text: "Any claim arising out of or relating to these Terms or the Service must be commenced within one (1) year after the claimant knew or reasonably should have known of the facts giving rise to the claim, unless a longer period is mandated by applicable law." },
    ],
  },
  {
    key: "amendments",
    title: "Amendments to These Terms",
    clauses: [
      { name: "Right to amend", text: "We may amend these Terms from time to time. The effective date above indicates the current version." },
      { name: "Notice of material changes", text: "We shall give not less than thirty (30) days' prior notice of any amendment that materially and adversely affects your rights. Other amendments take effect upon publication." },
      { name: "Acceptance of changes", text: "If you do not accept a material amendment, you may terminate these Terms before it takes effect. Your continued use of the Service after an amendment takes effect constitutes acceptance of the amended Terms." },
    ],
  },
  {
    key: "general",
    title: "General Provisions",
    clauses: [
      { name: "Entire agreement", text: "These Terms constitute the entire agreement between the parties with respect to the Service and supersede all prior or contemporaneous proposals, communications and understandings, whether oral or written, relating to that subject matter, unless the parties have executed a separate written agreement that expressly provides otherwise." },
      { name: "Independent contractors", text: "The parties are independent contractors. Nothing in these Terms creates a partnership, employment, agency or joint venture relationship between them." },
      { name: "Assignment", text: "You may not assign or transfer these Terms without Perceptric's prior written consent. Perceptric may assign these Terms to an affiliate, or to a successor to all or substantially all of its business relating to the Service, upon notice to you. Any purported assignment in violation of this clause is void." },
      { name: "Force majeure", text: "Neither party shall be liable for any delay or failure in performance caused by events beyond its reasonable control, including acts of God, war, epidemic, governmental action, changes in law, cyberattacks, widespread internet or hosting outages, or the withdrawal of a third-party platform's interface. This clause does not excuse any obligation to pay fees." },
      { name: "Export and sanctions compliance", text: "You represent that you are not located in, or organized under the laws of, any jurisdiction subject to comprehensive United States sanctions, and are not identified on any United States government list of restricted parties. You shall comply with all applicable export control and sanctions laws." },
      { key: "notices", name: "Notices", text: `Perceptric shall deliver notices to the email address associated with your account. You shall deliver legal notices to ${legal} or by mail to the address in [[contact]]. Notices sent by email are deemed received on the first business day after transmission. Notices sent by mail are deemed received three (3) business days after posting.` },
      { name: "Electronic acceptance", text: "Acceptance of these Terms by electronic means has the same legal effect as a handwritten signature." },
      { name: "No third-party beneficiaries", text: "Except as expressly stated in [[dpa]], these Terms confer no rights on any third party." },
      { name: "Severability", text: "If any provision of these Terms is held invalid or unenforceable, it shall be reformed to the minimum extent necessary to render it enforceable, and the remaining provisions shall continue in full force and effect." },
      { name: "Waiver", text: "No failure or delay by either party in exercising any right shall operate as a waiver of that right or of any other right." },
      { name: "Construction and language", text: "The rule of construction that ambiguities are to be resolved against the drafting party shall not apply. These Terms are drafted in English. In the event of any conflict between the English version and any translation, the English version shall prevail." },
    ],
  },
  { key: "contact", title: "Contact Information", clauses: [{ name: "Inquiries", text: "Inquiries concerning these Terms or the Service should be directed as follows:", table: table(["Matter", "Contact"], CONTACTS) }] },
  {
    key: "dpa",
    label: "Schedule 1",
    prefix: "S1",
    title: "Data Processing Addendum",
    clauses: [
      { name: "Application", text: `This Schedule applies to the extent that Perceptric processes, on your behalf, personal data contained in Customer Data ("Personal Data"). In this Schedule, "Customer" means you, and "Data Protection Laws" means all laws applicable to the processing of Personal Data under these Terms, including Regulation (EU) 2016/679 (the "EU GDPR"), the EU GDPR as it forms part of the law of the United Kingdom (the "UK GDPR"), the Swiss Federal Act on Data Protection, and the California Consumer Privacy Act of 2018, as amended (the "CCPA"). "Controller", "processor", "data subject" and "processing" have the meanings given in the EU GDPR.` },
      { name: "Roles", text: "Customer is the controller of Personal Data, or a processor acting on behalf of another controller, and Perceptric is Customer's processor. The details of the processing are set out in [[annex-a]]. Each party shall comply with its respective obligations under Data Protection Laws." },
      { name: "Instructions", text: "Perceptric shall process Personal Data only on Customer's documented instructions, including with regard to international transfers, unless required to do otherwise by law, in which case Perceptric shall inform Customer of that requirement before processing where legally permitted. These Terms, and Customer's configuration and use of the Service, constitute Customer's complete instructions. Perceptric shall inform Customer if, in its opinion, an instruction infringes Data Protection Laws." },
      { name: "Confidentiality of personnel", text: "Perceptric shall ensure that all persons authorized to process Personal Data are bound by appropriate obligations of confidentiality." },
      { name: "Security", text: "Perceptric shall implement and maintain appropriate technical and organizational measures to protect Personal Data, including those described in [[annex-b]]. Perceptric may update those measures, provided that the overall level of protection is not materially reduced." },
      { key: "sub-processors", name: "Sub-processors", text: "Customer grants Perceptric general authorization to engage the sub-processors listed in [[annex-c]]. Perceptric shall give Customer not less than thirty (30) days' prior notice of the addition or replacement of any sub-processor. Customer may object on reasonable data protection grounds within that period. If the parties are unable to resolve the objection, Customer may terminate these Terms. Perceptric shall impose on each sub-processor data protection obligations that are, in substance, no less protective than those in this Schedule, and shall remain liable for each sub-processor's performance." },
      { name: "Data subject requests", text: "Taking into account the nature of the processing, Perceptric shall provide reasonable assistance to enable Customer to respond to requests from data subjects. If Perceptric receives such a request directly, it shall refer the request to Customer where Customer can be identified, and shall not otherwise respond except as required by law." },
      { name: "Assistance", text: "Perceptric shall provide reasonable assistance to Customer in connection with security obligations, breach notifications, data protection impact assessments and consultations with supervisory authorities, taking into account the nature of the processing and the information available to Perceptric." },
      { name: "Personal data breaches", text: "Perceptric shall notify Customer without undue delay after becoming aware of a breach of security leading to the accidental or unlawful destruction, loss, alteration, or unauthorized disclosure of or access to Personal Data in its custody. The notice shall include the information reasonably available to Perceptric that Customer requires in order to meet its own notification obligations. Such notice is not an admission of fault or liability." },
      { name: "Audits", text: "Perceptric shall make available to Customer, upon request, the information necessary to demonstrate compliance with this Schedule. Where that information is insufficient, or where a supervisory authority so requires, Perceptric shall permit and contribute to an audit by Customer or an independent auditor bound by confidentiality, upon not less than thirty (30) days' prior notice, during normal business hours, at Customer's expense and, except following a personal data breach or where a supervisory authority requires otherwise, not more than once in any twelve (12) month period." },
      { key: "dpa-deletion", name: "Return and deletion", text: "Customer may delete Personal Data at any time using the controls in the Service. Upon termination of these Terms, Perceptric shall, at Customer's choice, delete or return Personal Data, and shall delete existing copies unless applicable law requires their retention. Backup copies are deleted in the ordinary course within the period stated in the Privacy Policy and remain subject to this Schedule until deleted." },
      { name: "CCPA", text: "To the extent that the CCPA applies, Perceptric is Customer's service provider and processes Personal Data for the limited business purposes set out in [[annex-a]]. Perceptric shall not (a) sell or share Personal Data; (b) retain, use or disclose Personal Data for any purpose other than those business purposes or outside the direct business relationship between the parties; or (c) combine Personal Data with personal information obtained from other sources, except as the CCPA permits. Perceptric shall comply with the CCPA, provide the level of privacy protection that it requires, and notify Customer if it determines that it can no longer do so. Customer may take reasonable and appropriate steps to ensure that Personal Data is used in a manner consistent with the CCPA and, upon notice, to stop and remediate any unauthorized use." },
      { key: "sccs", name: "International transfers", text: `To the extent that Customer transfers Personal Data subject to the EU GDPR to Perceptric in a country that is not the subject of an adequacy decision, the Standard Contractual Clauses annexed to Commission Implementing Decision (EU) 2021/914 (the "SCCs") are incorporated into this Schedule and apply as follows:`, items: ["Module Two applies where Customer is a controller, and Module Three applies where Customer is a processor;", "in Clause 7, the optional docking clause applies;", "in Clause 9(a), Option 2 applies, with the notice period stated in [[sub-processors]];", "in Clause 11, the optional language does not apply;", "in Clause 17, Option 1 applies and the SCCs are governed by the law of Ireland;", "for the purposes of Clause 18(b), disputes shall be resolved before the courts of Ireland; and", "Annex I of the SCCs is completed with the parties' details under these Terms and [[annex-a]], with Customer as data exporter and Perceptric as data importer, and the competent supervisory authority is determined in accordance with Clause 13; Annex II is completed with [[annex-b]]; and Annex III is completed with [[annex-c]]."] },
      { name: "United Kingdom and Switzerland", text: "To the extent that the UK GDPR applies to a transfer, the SCCs apply as amended by the International Data Transfer Addendum issued by the Information Commissioner under section 119A of the Data Protection Act 2018, the tables of which are completed with the information in this Schedule, and which neither party may terminate under its Section 19. To the extent that the Swiss Federal Act on Data Protection applies, references in the SCCs to the EU GDPR and to Member States are read as references to that Act and to Switzerland, and the competent supervisory authority is the Federal Data Protection and Information Commissioner." },
      { name: "Precedence and liability", text: "In the event of a conflict, the SCCs prevail over this Schedule, and this Schedule prevails over the remainder of these Terms. The liability of each party under this Schedule is subject to [[liability]], provided that nothing in these Terms limits the liability of either party to data subjects under the SCCs or Data Protection Laws." },
    ],
  },
  { key: "annex-a", label: "Annex A", title: "Details of Processing", body: table(["Item", "Description"], PROCESSING) },
  { key: "annex-b", label: "Annex B", title: "Security Measures", body: table(["Measure", "Description"], SECURITY) },
  { key: "annex-c", label: "Annex C", title: "Sub-processors", body: table(["Sub-processor", "Function", "Location"], SUBPROCESSORS) },
];

export const termsPage = (parts: { css: string }) => docPage({ name: "Terms of Service", about: ABOUT, path: TERMS, effective: EFFECTIVE, sections: SECTIONS, css: parts.css });
