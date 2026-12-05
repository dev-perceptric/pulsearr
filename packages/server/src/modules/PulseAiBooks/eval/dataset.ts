// PulseARR B5: the accuracy test set. A small SaaS company's bank and card lines for 2026, written the way bank feeds
// write them ("SQ *BLUE BOTTLE 4521 SAN FRANCISCO CA"), each with the account a bookkeeper would pick.
//
// January to June are the company's past labels (what it has already labeled). July to December are the 2,000 lines
// to label. About a quarter of the vendors only show up in the second half, so they are not in the past labels. Some
// lines are hard on purpose: Google bills for ads, Workspace and Cloud; Uber for rides and food; Amazon for supplies
// and hosting; Gusto for wages, payroll taxes and its own fee.
//
// Everything comes from a seeded random number generator: the same seed always gives the same lines.
import { BookAccount } from '../lib/accounts';
import { LabeledLine } from '../lib/prompt';

export interface EvalLine {
  id: number;
  bankAccountId: number;
  date: string;
  amount: number;
  payee: string | null;
  description: string;
  /** The right account. */
  accountId: number;
  /** Whether the vendor is in the past labels. */
  known: boolean;
}

export interface EvalDataset {
  seed: number;
  accounts: BookAccount[];
  /** The company's labeled lines from January to June, latest first. */
  history: LabeledLine[];
  lines: EvalLine[];
}

// ---------- the chart of accounts ----------

export const ACCOUNTS: BookAccount[] = [
  {
    id: 1000,
    code: '1000',
    name: 'Operating Checking',
    type: 'bank',
    description: 'Main business checking account',
  },
  {
    id: 1001,
    code: '1010',
    name: 'Savings',
    type: 'bank',
    description: 'Business savings account',
  },
  {
    id: 1002,
    code: '1020',
    name: 'Amex Business Card',
    type: 'credit-card',
    description: 'Company credit card',
  },
  {
    id: 1003,
    code: '1030',
    name: 'Petty Cash',
    type: 'cash',
    description: null,
  },
  {
    id: 1100,
    code: '1100',
    name: 'Accounts Receivable',
    type: 'accounts-receivable',
    description: null,
  },
  {
    id: 2000,
    code: '2000',
    name: 'Accounts Payable',
    type: 'accounts-payable',
    description: null,
  },
  {
    id: 2100,
    code: '2100',
    name: 'Sales Tax Payable',
    type: 'tax-payable',
    description: null,
  },
  {
    id: 3000,
    code: '3000',
    name: "Owner's Contributions",
    type: 'equity',
    description: 'Money the owner puts into the company',
  },
  {
    id: 3001,
    code: '3010',
    name: 'Owner Draws',
    type: 'equity',
    description: 'Money the owner takes out for personal use',
  },
  {
    id: 4000,
    code: '4000',
    name: 'Subscription Revenue',
    type: 'income',
    description:
      'SaaS subscriptions: Stripe payouts and annual plan payments from customers',
  },
  {
    id: 4001,
    code: '4010',
    name: 'Services Revenue',
    type: 'income',
    description: 'Consulting, onboarding and implementation work for customers',
  },
  {
    id: 4100,
    code: '4100',
    name: 'Interest Income',
    type: 'other-income',
    description: 'Interest from bank accounts',
  },
  {
    id: 4101,
    code: '4110',
    name: 'Other Income',
    type: 'other-income',
    description: 'Tax refunds, card cashback and other one-off money in',
  },
  {
    id: 5000,
    code: '5000',
    name: 'Cloud Hosting',
    type: 'cost-of-goods-sold',
    description:
      'Servers, databases, storage and monitoring that run the product',
  },
  {
    id: 5001,
    code: '5010',
    name: 'Payment Processing Fees',
    type: 'cost-of-goods-sold',
    description: 'Stripe and other payment fees',
  },
  {
    id: 5002,
    code: '5020',
    name: 'Third-party APIs',
    type: 'cost-of-goods-sold',
    description:
      'Usage-based APIs inside the product: SMS, email sending, AI models, maps',
  },
  {
    id: 5003,
    code: '5030',
    name: 'Customer Support Tools',
    type: 'cost-of-goods-sold',
    description: 'Help desk and customer chat software',
  },
  {
    id: 6000,
    code: '6000',
    name: 'Wages',
    type: 'expense',
    description: 'Net payroll to employees',
  },
  {
    id: 6001,
    code: '6010',
    name: 'Payroll Taxes',
    type: 'expense',
    description: 'Employer and withheld payroll taxes',
  },
  {
    id: 6002,
    code: '6020',
    name: 'Employee Benefits',
    type: 'expense',
    description: 'Health insurance, 401k, stipends',
  },
  {
    id: 6003,
    code: '6030',
    name: 'Contractors',
    type: 'expense',
    description: 'Freelancers and contractors',
  },
  {
    id: 6100,
    code: '6100',
    name: 'Rent',
    type: 'expense',
    description: 'Office rent and coworking',
  },
  {
    id: 6101,
    code: '6110',
    name: 'Utilities',
    type: 'expense',
    description: 'Electricity, gas, water',
  },
  {
    id: 6102,
    code: '6120',
    name: 'Internet & Phone',
    type: 'expense',
    description: 'Internet service and mobile phones',
  },
  {
    id: 6200,
    code: '6200',
    name: 'Software Subscriptions',
    type: 'expense',
    description: 'Software the team uses to work (not the product itself)',
  },
  {
    id: 6201,
    code: '6210',
    name: 'Advertising',
    type: 'expense',
    description: 'Online ads',
  },
  {
    id: 6202,
    code: '6220',
    name: 'Events & Sponsorships',
    type: 'expense',
    description: 'Conference tickets, booths and sponsorships',
  },
  {
    id: 6300,
    code: '6300',
    name: 'Travel',
    type: 'expense',
    description: 'Flights, hotels, rides, car rental',
  },
  {
    id: 6301,
    code: '6310',
    name: 'Meals',
    type: 'expense',
    description: 'Restaurants, coffee and food delivery',
  },
  {
    id: 6302,
    code: '6320',
    name: 'Office Supplies',
    type: 'expense',
    description: 'Supplies, snacks and small items for the office',
  },
  {
    id: 6303,
    code: '6330',
    name: 'Postage & Shipping',
    type: 'expense',
    description: null,
  },
  {
    id: 6400,
    code: '6400',
    name: 'Legal Fees',
    type: 'expense',
    description: 'Lawyers and legal services',
  },
  {
    id: 6401,
    code: '6410',
    name: 'Accounting Fees',
    type: 'expense',
    description: 'Bookkeeping, tax preparation, audit',
  },
  {
    id: 6402,
    code: '6420',
    name: 'Insurance',
    type: 'expense',
    description: 'Business insurance (not health)',
  },
  {
    id: 6403,
    code: '6430',
    name: 'Bank Fees',
    type: 'expense',
    description: 'Bank service charges and wire fees',
  },
  {
    id: 6500,
    code: '6500',
    name: 'Taxes & Licenses',
    type: 'expense',
    description: 'Franchise tax, state filings, business licenses, income tax',
  },
  {
    id: 6600,
    code: '6600',
    name: 'Training & Education',
    type: 'expense',
    description: 'Courses, books and learning',
  },
  {
    id: 6700,
    code: '6700',
    name: 'Computer Equipment',
    type: 'expense',
    description: 'Laptops, monitors and accessories',
  },
  {
    id: 7000,
    code: '7000',
    name: 'Interest Expense',
    type: 'other-expense',
    description: 'Interest on loans and card balances',
  },
  {
    id: 7001,
    code: '7010',
    name: 'Charitable Contributions',
    type: 'other-expense',
    description: null,
  },
];

const CHECKING = 1000;
const SAVINGS = 1001;
const CARD = 1002;

// ---------- vendors ----------

type Where = 'checking' | 'card' | 'savings';

interface Vendor {
  /** Description forms; {n4} {n6} {n7} {n10} digits, {id} letters and digits, {city} city and state, {md} month/day. */
  forms: string[];
  /** The clean name a bank feed sometimes gives as the payee. */
  payee?: string;
  account: number;
  min: number;
  max: number;
  dir: 'in' | 'out';
  /** Lines a month, on average. */
  perMonth: number;
  where: Where;
  /** Only in July to December: not in the past labels. */
  isNew?: boolean;
}

const v = (
  forms: string[],
  account: number,
  min: number,
  max: number,
  perMonth: number,
  where: Where = 'card',
  extra: Partial<Vendor> = {},
): Vendor => ({
  forms,
  account,
  min,
  max,
  perMonth,
  where,
  dir: 'out',
  ...extra,
});

const VENDORS: Vendor[] = [
  // Cloud hosting (cost of goods sold)
  v(
    ['AWS EMEA aws.amazon.co LU', 'Amazon Web Services AWS.Amazon.com WA'],
    5000,
    900,
    2600,
    1,
    'card',
    { payee: 'Amazon Web Services' },
  ),
  v(['GOOGLE *CLOUD {id} g.co/helppay#'], 5000, 300, 900, 1, 'card', {
    payee: 'Google Cloud',
  }),
  v(['HEROKU {id} HEROKU.COM CA'], 5000, 250, 400, 1),
  v(['DIGITALOCEAN.COM NY'], 5000, 40, 160, 1),
  v(['VERCEL INC. COVINA CA'], 5000, 20, 150, 1),
  v(['CLOUDFLARE CLOUDFLARE.COM CA'], 5000, 20, 250, 1),
  v(['MONGODB CLOUD {n7} NY'], 5000, 60, 300, 1, 'card', { isNew: true }),
  v(['DATADOG INC NEW YORK NY'], 5000, 150, 600, 1),
  v(['SENTRY FUNCTIONAL SOFTW SAN FRANCISCO CA'], 5000, 26, 80, 1),
  v(['SUPABASE PTE LTD SINGAPORE'], 5000, 25, 110, 1, 'card', { isNew: true }),
  v(['RENDER.COM SAN FRANCISCO CA'], 5000, 19, 85, 1, 'card', { isNew: true }),
  // Payment fees
  v(
    ['STRIPE BILLING FEE {id}', 'STRIPE RADAR FEES'],
    5001,
    15,
    120,
    1,
    'checking',
  ),
  // Third-party APIs
  v(
    ['TWILIO {id} TWILIO.COM CA', 'TWILIO SENDGRID {n7} CA'],
    5002,
    40,
    450,
    1,
    'card',
    { payee: 'Twilio' },
  ),
  v(['OPENAI *CHATGPT SUBSCR', 'OPENAI +14158799686 CA'], 5002, 20, 400, 1.2),
  v(['ANTHROPIC SAN FRANCISCO CA'], 5002, 50, 700, 1, 'card', { isNew: true }),
  v(['MAPBOX INC DC'], 5002, 5, 50, 1),
  v(['POSTMARK WILDBIT LLC PA'], 5002, 15, 50, 1, 'card', { isNew: true }),
  // Support tools
  v(['ZENDESK INC {n7} CA', 'ZENDESK *SUITE'], 5003, 115, 340, 1),
  v(['INTERCOM INC. SAN FRANCISCO CA'], 5003, 74, 400, 1, 'card', {
    isNew: true,
  }),
  // Payroll
  v(
    ['GUSTO PAYROLL {n6} NET {n6}', 'ACH DEBIT GUSTO NET {n6}'],
    6000,
    18000,
    32000,
    2,
    'checking',
  ),
  v(
    ['GUSTO TAX {n6} {n6}', 'ACH DEBIT GUSTO TAX {n6}'],
    6001,
    5000,
    10500,
    2,
    'checking',
  ),
  v(
    ['GUSTO FEE {n6}', 'ACH DEBIT GUSTO FEE {n6}'],
    6200,
    80,
    220,
    1,
    'checking',
  ),
  v(
    ['GUIDELINE 401K {n7}', 'GUIDELINE INC DES:401K'],
    6002,
    600,
    1400,
    1,
    'checking',
  ),
  v(
    ['BLUE SHIELD CA PREM {n10}', 'ACH DEBIT BLUESHIELDCA'],
    6002,
    2100,
    3400,
    1,
    'checking',
  ),
  v(['FORMA STIPEND {n7}'], 6002, 300, 900, 1, 'checking', { isNew: true }),
  // Contractors
  v(['UPWORK -{n7}REF', 'UPWORK ESCROW INC'], 6003, 150, 2200, 1.5),
  v(
    ['DEEL INC {id} SAN FRANCISCO', 'ACH DEBIT DEEL INC'],
    6003,
    2500,
    6500,
    1,
    'checking',
  ),
  v(
    ['ZELLE TO MARIA GONZALEZ CONF# {id}', 'ZELLE PAYMENT TO MARIA GONZALEZ'],
    6003,
    400,
    1600,
    1,
    'checking',
  ),
  v(['ZELLE TO KEVIN OKAFOR CONF# {id}'], 6003, 300, 1200, 1, 'checking', {
    isNew: true,
  }),
  v(['PAYONEER INC {n7}'], 6003, 500, 2000, 0.5, 'checking'),
  // Rent and office
  v(
    ['ACH DEBIT 450 BRYANT ST LLC RENT', '450 BRYANT ST LLC DES:RENT ID:{n6}'],
    6100,
    7200,
    7200,
    1,
    'checking',
  ),
  v(['WEWORK {n7} NEW YORK NY', 'WEWORK MEMBERSHIPS'], 6100, 450, 950, 1),
  v(
    ['PGANDE WEB ONLINE {n6}', 'PG&E DES:WEB ONLINE'],
    6101,
    180,
    520,
    1,
    'checking',
  ),
  v(['CITY OF SF WATER PWR'], 6101, 40, 120, 0.4, 'checking', { isNew: true }),
  v(['COMCAST BUSINESS 800-391-3000 PA'], 6102, 189, 249, 1),
  v(
    ['VERIZON WRLS {n6}-01 FL', 'VZWRLSS*APOCC VISN'],
    6102,
    210,
    380,
    1,
    'card',
    { payee: 'Verizon' },
  ),
  // Software
  v(['SLACK T{id} DUBLIN', 'SLACK TECHNOLOGIES'], 6200, 87, 340, 1, 'card', {
    payee: 'Slack',
  }),
  v(['NOTION LABS, INC. NOTION.SO CA'], 6200, 48, 160, 1),
  v(['FIGMA SAN FRANCISCO CA', 'FIGMA MONTHLY RENEWAL'], 6200, 45, 225, 1),
  v(
    ['GITHUB, INC. GITHUB.COM CA', 'GITHUB INC GITHUB.COM CA'],
    6200,
    21,
    252,
    1,
    'card',
    { payee: 'GitHub' },
  ),
  v(['ATLASSIAN SYDNEY', 'ATLASSIAN* JIRA CONFLUENCE'], 6200, 60, 300, 1),
  v(
    ['ZOOM.US 888-799-9666 CA', 'ZOOM.COM 888-799-9666'],
    6200,
    15.99,
    149.9,
    1,
    'card',
    { payee: 'Zoom' },
  ),
  v(
    ['GOOGLE *GSUITE_acme.io CC@GOOGLE.COM', 'GOOGLE *Workspace_acmeio'],
    6200,
    72,
    216,
    1,
    'card',
    { payee: 'Google Workspace' },
  ),
  v(['MSFT * E0{n7} MSBILL.INFO WA'], 6200, 12.5, 66, 0.6, 'card', {
    isNew: true,
  }),
  v(['1PASSWORD TORONTO ON'], 6200, 19.95, 79.8, 1),
  v(['LINEAR ORBIT INC SAN FRANCISCO'], 6200, 32, 128, 1, 'card', {
    isNew: true,
  }),
  v(['HUBSPOT INC. CAMBRIDGE MA'], 6200, 50, 890, 1),
  v(
    ['ADOBE *CREATIVE CLD SAN JOSE CA', 'ADOBE  *ACROPRO SUBS'],
    6200,
    22.99,
    89.99,
    1,
    'card',
    { payee: 'Adobe' },
  ),
  v(['DROPBOX*{id} DB.TT/CCHELP CA'], 6200, 19.99, 59.99, 1),
  v(['LOOM, INC. SAN FRANCISCO CA'], 6200, 15, 75, 1, 'card', { isNew: true }),
  v(['CALENDLY ATLANTA GA'], 6200, 12, 48, 1),
  v(['DOCUSIGN INC SAN FRANCISCO'], 6200, 25, 65, 0.5),
  v(['RETOOL INC SAN FRANCISCO'], 6200, 50, 250, 1, 'card', { isNew: true }),
  v(['APPLE.COM/BILL 866-712-7753 CA'], 6200, 2.99, 29.99, 0.8, 'card', {
    payee: 'Apple',
  }),
  // Advertising
  v(
    ['GOOGLE *ADS{n10} cc@google.com', 'GOOGLE*ADS{n7}'],
    6201,
    250,
    3200,
    2,
    'card',
    { payee: 'Google Ads' },
  ),
  v(
    ['FACEBK *{id} fb.me/ads CA', 'META ADS {id}'],
    6201,
    150,
    1800,
    2,
    'card',
    { payee: 'Meta' },
  ),
  v(['LINKEDIN *{id} LNKD.IN/BILL', 'LINKEDIN ADS {n7}'], 6201, 300, 1500, 1),
  v(['REDDIT ADS SAN FRANCISCO'], 6201, 100, 600, 1, 'card', { isNew: true }),
  v(['X CORP. PAID FEATURES', 'X ADS {n7}'], 6201, 50, 400, 0.6, 'card', {
    isNew: true,
  }),
  // Events
  v(['EVENTBRITE *SAASTR ANNUAL', 'SAASTR INC'], 6202, 499, 1799, 0.3, 'card', {
    isNew: true,
  }),
  v(['WEB SUMMIT LISBON', 'TECHCRUNCH DISRUPT'], 6202, 695, 2400, 0.2),
  // Travel
  v(
    ['UNITED {n10} UNITED.COM TX', 'UNITED AIRLINES 0162{n7}'],
    6300,
    189,
    780,
    1,
    'card',
    { payee: 'United Airlines' },
  ),
  v(['DELTA AIR {n10} DELTA.COM GA'], 6300, 210, 690, 0.6),
  v(['SOUTHWES {n10} 800-435-9792 TX'], 6300, 98, 420, 0.5, 'card', {
    isNew: true,
  }),
  v(
    ['UBER *TRIP HELP.UBER.COM CA', 'UBER   *TRIP {id}'],
    6300,
    12,
    68,
    4,
    'card',
    { payee: 'Uber' },
  ),
  v(['LYFT   *RIDE {md} LYFT.COM CA'], 6300, 9, 55, 2),
  v(['MARRIOTT {city}', 'COURTYARD BY MARRIOTT {city}'], 6300, 180, 620, 0.7),
  v(
    ['HILTON HOTELS {city}', 'HAMPTON INN {city}'],
    6300,
    140,
    480,
    0.5,
    'card',
    { isNew: true },
  ),
  v(['AIRBNB * HM{id} AIRBNB.COM CA'], 6300, 220, 1300, 0.4),
  v(
    ['HERTZ RENT-A-CAR {city}', 'ENTERPRISE RENT-A-CAR {city}'],
    6300,
    90,
    420,
    0.3,
    'card',
    { isNew: true },
  ),
  v(['CLEAR *CLEARME.COM'], 6300, 189, 189, 0.1),
  // Meals
  v(
    ['UBER   *EATS {id} HELP.UBER.COM', 'UBER *EATS PENDING'],
    6301,
    18,
    140,
    3,
    'card',
    { payee: 'Uber Eats' },
  ),
  v(
    ['DOORDASH*{id} SAN FRANCISCO CA', 'DD *DOORDASH SWEETGREEN'],
    6301,
    22,
    180,
    3,
    'card',
    { payee: 'DoorDash' },
  ),
  v(
    ['STARBUCKS STORE {n4} {city}', 'STARBUCKS {n6}'],
    6301,
    4.5,
    38,
    3,
    'card',
    { payee: 'Starbucks' },
  ),
  v(['SQ *BLUE BOTTLE COFFEE {city}', 'SQ *BLUE BOTTLE {n4}'], 6301, 5, 42, 2),
  v(['SWEETGREEN {city}', 'SWEETGREEN SOMA'], 6301, 14, 96, 2),
  v(['TST* NOPA SAN FRANCISCO CA', 'TST* FLOUR + WATER'], 6301, 60, 420, 0.8),
  v(
    ['SQ *TARTINE BAKERY SAN FRANCISCO', 'SQ *TARTINE MANUFACTORY'],
    6301,
    12,
    85,
    1,
    'card',
    { isNew: true },
  ),
  v(['CHIPOTLE {n4} {city}'], 6301, 11, 70, 1.5),
  v(['GRUBHUB*{id}', 'GRUBHUB HOLDINGS'], 6301, 25, 210, 1, 'card', {
    isNew: true,
  }),
  v(['EZCATER* {id} 800-488-1803 MA'], 6301, 180, 900, 0.5, 'card', {
    isNew: true,
  }),
  // Office supplies
  v(['STAPLES {n5} {city}', 'STAPLES DIRECT {n7}'], 6302, 18, 240, 1),
  v(['OFFICE DEPOT {n4} {city}'], 6302, 15, 190, 0.5, 'card', { isNew: true }),
  v(
    ['AMZN Mktp US*{id} Amzn.com/bill WA', 'AMAZON.COM*{id} AMZN.COM/BILL WA'],
    6302,
    9,
    320,
    4,
    'card',
    { payee: 'Amazon' },
  ),
  v(['COSTCO WHSE #{n4} {city}'], 6302, 85, 460, 1),
  v(['SNACKNATION'], 6302, 200, 450, 0.5, 'card', { isNew: true }),
  // Postage
  v(['USPS PO {n10} {city}', 'USPS.COM CLICKNSHIP'], 6303, 8, 75, 1),
  v(['FEDEX {n10} MEMPHIS TN', 'FEDEX OFFIC{n5} {city}'], 6303, 14, 160, 0.7),
  v(['THE UPS STORE {n4} {city}'], 6303, 12, 95, 0.5, 'card', { isNew: true }),
  // Legal and accounting
  v(
    ['COOLEY LLP ACH {n7}', 'WIRE OUT COOLEY LLP'],
    6400,
    1500,
    9500,
    0.4,
    'checking',
  ),
  v(['CLERKY INC SAN FRANCISCO'], 6400, 99, 799, 0.2),
  v(['LEGALZOOM* {n7}'], 6400, 39, 349, 0.3, 'card', { isNew: true }),
  v(
    ['PILOT.COM {id} SAN FRANCISCO', 'ACH DEBIT PILOT.COM'],
    6401,
    599,
    1499,
    1,
    'checking',
  ),
  v(['BENCH ACCOUNTING VANCOUVER'], 6401, 299, 499, 0.3, 'checking', {
    isNew: true,
  }),
  // Insurance
  v(
    ['EMBROKER INSURANCE {n7}', 'ACH DEBIT EMBROKER'],
    6402,
    900,
    3200,
    0.4,
    'checking',
  ),
  v(['VOUCH INSURANCE SAN FRANCISCO'], 6402, 400, 1800, 0.3, 'checking', {
    isNew: true,
  }),
  // Bank fees
  v(
    ['MONTHLY SERVICE FEE', 'SERVICE CHARGE ANALYSIS'],
    6403,
    15,
    35,
    1,
    'checking',
  ),
  v(['WIRE TRANSFER FEE', 'OUTGOING WIRE FEE'], 6403, 25, 45, 0.5, 'checking'),
  v(['FOREIGN TRANSACTION FEE', 'INTL TRANSACTION FEE'], 6403, 1, 18, 0.8),
  // Taxes and licenses
  v(
    ['DE DIV OF CORPORATIONS FRANCHISE TAX', 'STATE OF DELAWARE FRANCHISE TAX'],
    6500,
    400,
    1200,
    0.15,
    'checking',
  ),
  v(
    ['FRANCHISE TAX BD DES:CA TAX PMT', 'CA SECRETARY OF STATE'],
    6500,
    25,
    800,
    0.2,
    'checking',
  ),
  v(
    ['IRS USATAXPYMT {n10}', 'IRS DES:USATAXPYMT'],
    6500,
    2000,
    9000,
    0.2,
    'checking',
    { isNew: true },
  ),
  v(['SF TREASURER BUSINESS REG'], 6500, 75, 525, 0.1, 'checking', {
    isNew: true,
  }),
  // Training
  v(['UDEMY ONLINE COURSES', 'UDEMY: ONLINE COURSES'], 6600, 12.99, 199, 0.6),
  v(["O'REILLY MEDIA SEBASTOPOL CA"], 6600, 49, 499, 0.3, 'card', {
    isNew: true,
  }),
  v(['COURSERA.ORG MOUNTAIN VIEW'], 6600, 49, 399, 0.3),
  // Computer equipment
  v(
    ['APPLE STORE #R{n3} {city}', 'APPLE.COM/US 800-676-2775'],
    6700,
    129,
    3499,
    0.4,
    'card',
    { payee: 'Apple' },
  ),
  v(['BEST BUY {n8} {city}'], 6700, 29, 1299, 0.3),
  v(['DELL MARKETING L.P. ROUND ROCK TX'], 6700, 249, 1899, 0.2, 'card', {
    isNew: true,
  }),
  // Interest and charity
  v(['INTEREST CHARGE ON PURCHASES', 'INTEREST CHARGE'], 7000, 3, 140, 0.4),
  v(
    ['AMERICAN RED CROSS DONATION', 'GOFUNDME DONATION'],
    7001,
    25,
    500,
    0.15,
    'card',
    { isNew: true },
  ),
  // Transfers
  v(
    ['ONLINE TRANSFER TO SAV XXXXXX{n4} REF #{id}', 'TRANSFER TO SAVINGS {n4}'],
    SAVINGS,
    2000,
    20000,
    0.8,
    'checking',
  ),
  v(
    ['AMEX EPAYMENT ACH PMT', 'AMERICAN EXPRESS ACH PMT {n6}'],
    CARD,
    4000,
    26000,
    1,
    'checking',
  ),
  // Owner
  v(
    [
      'ONLINE TRANSFER TO J SMITH PERSONAL CHK',
      'ZELLE TO JORDAN SMITH (OWNER)',
    ],
    3001,
    1000,
    6000,
    0.5,
    'checking',
  ),
  // Money in
  v(
    ['STRIPE TRANSFER ST-{id}', 'STRIPE DES:TRANSFER ID:ST-{id}'],
    4000,
    2000,
    24000,
    8,
    'checking',
    { dir: 'in', payee: 'Stripe' },
  ),
  v(
    [
      'WIRE TYPE:WIRE IN ORIG:GLOBEX CORP INV {n4} ANNUAL PLAN',
      'ACH CREDIT INITECH LLC INV {n4} SUBSCRIPTION',
    ],
    4000,
    6000,
    36000,
    0.6,
    'checking',
    { dir: 'in' },
  ),
  v(
    [
      'WIRE TYPE:WIRE IN ORIG:ACME GMBH IMPLEMENTATION SVCS',
      'ACH CREDIT UMBRELLA CO CONSULTING INV {n4}',
    ],
    4001,
    2500,
    15000,
    0.4,
    'checking',
    { dir: 'in' },
  ),
  v(['INTEREST PAYMENT', 'INTEREST EARNED'], 4100, 3, 95, 1, 'savings', {
    dir: 'in',
  }),
  v(
    ['IRS TREAS 310 TAX REF', 'CA FTB TAX REFUND'],
    4101,
    200,
    4000,
    0.1,
    'checking',
    { dir: 'in', isNew: true },
  ),
  v(
    ['CASHBACK REWARD', 'REWARDS REDEMPTION CREDIT'],
    4101,
    20,
    300,
    0.4,
    'card',
    { dir: 'in' },
  ),
  v(
    ['ONLINE TRANSFER FROM SAV XXXXXX{n4}', 'TRANSFER FROM SAVINGS {n4}'],
    SAVINGS,
    1000,
    15000,
    0.4,
    'checking',
    { dir: 'in' },
  ),
  v(
    ['MOBILE PAYMENT - THANK YOU', 'AUTOPAY PAYMENT - THANK YOU'],
    CHECKING,
    4000,
    26000,
    1,
    'card',
    { dir: 'in' },
  ),
  v(
    [
      'DEPOSIT FROM JORDAN SMITH OWNER',
      'ONLINE TRANSFER FROM J SMITH PERSONAL',
    ],
    3000,
    5000,
    25000,
    0.15,
    'checking',
    { dir: 'in', isNew: true },
  ),
];

const CITIES = [
  'SAN FRANCISCO CA',
  'OAKLAND CA',
  'NEW YORK NY',
  'BROOKLYN NY',
  'AUSTIN TX',
  'SEATTLE WA',
  'CHICAGO IL',
  'BOSTON MA',
  'DENVER CO',
  'LOS ANGELES CA',
  'PALO ALTO CA',
  'MIAMI FL',
];

// ---------- the seeded generator ----------

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';

function fill(form: string, r: () => number, date: string): string {
  const digits = (n: number) =>
    Array.from({ length: n }, () => Math.floor(r() * 10)).join('');
  return form
    .replace(/\{n(\d+)\}/g, (_, n) => digits(Number(n)))
    .replace(/\{id\}/g, () =>
      Array.from(
        { length: 6 },
        () => LETTERS[Math.floor(r() * LETTERS.length)],
      ).join(''),
    )
    .replace(/\{city\}/g, () => CITIES[Math.floor(r() * CITIES.length)])
    .replace(/\{md\}/g, () => date.slice(5).replace('-', ''));
}

/** A Poisson count with this average. */
function count(mean: number, r: () => number): number {
  const l = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= r();
  } while (p > l);
  return k - 1;
}

const bankOf = (w: Where) =>
  w === 'checking' ? CHECKING : w === 'savings' ? SAVINGS : CARD;

/**
 * Everyday spending (meals, travel, ads, supplies) and Stripe payouts come many times a month. Fixed bills (rent,
 * payroll, subscriptions) keep their own count. This makes about 400 lines a month, like a 20-person startup.
 */
const BUSY = new Set([
  4000, 5001, 5002, 6003, 6201, 6202, 6300, 6301, 6302, 6303, 6600, 6700,
]);
const BUSY_TIMES = 5;

function monthLines(month: number, r: () => number, newToo: boolean) {
  const out: Omit<EvalLine, 'id'>[] = [];
  const days = new Date(Date.UTC(2026, month, 0)).getUTCDate();
  for (const vendor of VENDORS) {
    if (vendor.isNew && !newToo) continue;
    const n = count(
      vendor.perMonth * (BUSY.has(vendor.account) ? BUSY_TIMES : 1),
      r,
    );
    for (let i = 0; i < n; i += 1) {
      const d = 1 + Math.floor(r() * days);
      const date = `2026-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const size = vendor.min + (vendor.max - vendor.min) * r() ** 1.6;
      const amount = Math.round(size * 100) / 100;
      const form = vendor.forms[Math.floor(r() * vendor.forms.length)];
      out.push({
        bankAccountId: bankOf(vendor.where),
        date,
        amount: vendor.dir === 'in' ? amount : -amount,
        // Bank feeds give a clean merchant name for some card lines.
        payee: vendor.payee && r() < 0.5 ? vendor.payee : null,
        description: fill(form, r, date),
        accountId: vendor.account,
        known: !vendor.isNew,
      });
    }
  }
  return out;
}

export const EVAL_SEED = 20261205;
export const EVAL_SIZE = 2000;

export function buildDataset(seed = EVAL_SEED, size = EVAL_SIZE): EvalDataset {
  const r = rng(seed);
  const past: Omit<EvalLine, 'id'>[] = [];
  for (let m = 1; m <= 6; m += 1) past.push(...monthLines(m, r, false));
  let later: Omit<EvalLine, 'id'>[] = [];
  for (let m = 7; m <= 12; m += 1) later.push(...monthLines(m, r, true));
  if (later.length < size)
    throw new Error(`only ${later.length} lines for a test set of ${size}`);
  // Keep `size` lines, picked at random, in date order.
  for (let i = later.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [later[i], later[j]] = [later[j], later[i]];
  }
  later = later.slice(0, size);
  const byDate = (
    a: { date: string; description: string },
    b: { date: string; description: string },
  ) =>
    a.date.localeCompare(b.date) || a.description.localeCompare(b.description);
  later.sort(byDate);
  past.sort(byDate).reverse();
  return {
    seed,
    accounts: ACCOUNTS,
    history: past.map((l) => ({
      text: l.description || l.payee || '',
      amount: l.amount,
      accountId: l.accountId,
    })),
    lines: later.map((l, i) => ({ id: i + 1, ...l })),
  };
}
