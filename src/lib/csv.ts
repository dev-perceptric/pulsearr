// CSV text for exports. Fields are quoted when they need it, rows end in CRLF, and a byte order mark up front makes
// Excel read accents right. Names and emails come from a team's own customers, so a text field that a spreadsheet
// would run as a formula (it starts with =, +, -, @, a tab or a return) gets a ' in front and stays text.

const field = (v: string | null) => {
  const s = v == null ? "" : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (header: string[], rows: (string | null)[][]) => `\ufeff${[header, ...rows].map((r) => r.map(field).join(",")).join("\r\n")}\r\n`;
