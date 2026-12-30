// Shared by the contacts page and its API routes.

export const CONTACT_STATUSES = [
  "new",
  "emailed",
  "called",
  "replied",
  "talking",
  "booked",
  "won",
  "lost",
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const STATUS_LABELS: Record<ContactStatus, string> = {
  new: "New",
  emailed: "Emailed",
  called: "Called",
  replied: "Replied",
  talking: "In talks",
  booked: "Call booked",
  won: "Deal done",
  lost: "Not interested",
};

export function isContactStatus(v: unknown): v is ContactStatus {
  return CONTACT_STATUSES.includes(v as ContactStatus);
}

export interface ContactRow {
  id: string;
  website: string;
  name: string;
  email: string | null;
  phone: string;
  status: ContactStatus;
  lastContactAt: string | null;
  /** When their latest email came, until it is opened or answered. */
  newReplyAt: string | null;
  /** When their system last answered by itself. Only the list knows this. */
  autoReplyAt?: string | null;
  /** When an email was written for them that has not been sent yet. */
  draftAt: string | null;
  /** When an email to this address came back, and why. */
  undeliveredAt: string | null;
  undeliveredNote: string;
  /** Same moment as draftAt when that draft is a follow-up. */
  followUpAt: string | null;
  /** When the draft goes out by itself. */
  scheduledAt: string | null;
  /** Why a scheduled email did not go out. */
  scheduleNote: string;
  extra: Record<string, string>;
}

/** A column you added yourself. */
export interface ContactColumn {
  id: string;
  name: string;
}

/** Built-in columns that can be hidden. */
export const HIDEABLE = {
  name: "Name",
  phone: "Phone",
  lastContact: "Last contact",
} as const;

export type Hideable = keyof typeof HIDEABLE;

export const MAX_COLUMNS = 20;

export interface ContactFields {
  website: string;
  name: string;
  email: string;
  phone: string;
}

export const FIELD_LABELS: Record<keyof ContactFields, string> = {
  website: "Website",
  name: "Name",
  email: "Email",
  phone: "Phone",
};

export const CONTACT_FIELDS = Object.keys(
  FIELD_LABELS,
) as (keyof ContactFields)[];

/** What a column in an uploaded file can hold. */
export type ImportField = keyof ContactFields | "subject" | "message";

export const IMPORT_LABELS: Record<ImportField, string> = {
  ...FIELD_LABELS,
  subject: "Email subject",
  message: "Email message",
};

export const IMPORT_FIELDS = Object.keys(IMPORT_LABELS) as ImportField[];

export const MAX_IMPORT_ROWS = 5000;

const text = (v: unknown, max = 200) =>
  (typeof v === "string" || typeof v === "number" ? String(v) : "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** "https://www.Example.com/" and "example.com" are the same site. */
export function cleanWebsite(v: unknown): string {
  return text(v)
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

export function isEmail(v: string): boolean {
  return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i.test(v);
}

export function cleanContact(raw: unknown): ContactFields {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    website: cleanWebsite(r.website),
    name: text(r.name),
    email: text(r.email)
      .replace(/^mailto:/i, "")
      .toLowerCase(),
    phone: text(r.phone, 60),
  };
}

/** The one reason for not sending that is good news. */
export const REPLIED_FIRST = "They replied first.";

export interface Draft {
  subject: string;
  text: string;
  /** Sent with the logo, colors and button, instead of as plain text. */
  design: boolean;
}

/** An email to send later. The line breaks in the message stay. */
export function cleanDraft(raw: unknown): Draft {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    subject: text(r.subject),
    text: (typeof r.text === "string" ? r.text : "")
      .replace(/\r\n?/g, "\n")
      .trim()
      .slice(0, 20_000),
    design: r.design === true,
  };
}

/** Keeps only values for columns that exist. */
export function cleanExtra(
  raw: unknown,
  columnIds: string[],
): Record<string, string> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return Object.fromEntries(
    columnIds.map((id) => [id, text(r[id], 500)]).filter(([, v]) => v),
  );
}

/** Works out which column holds what, from the headings or else from the values. */
export function guessColumns(rows: string[][]): {
  columns: Record<ImportField, number>;
  hasHeader: boolean;
} {
  const head = (rows[0] ?? []).map((h) => h.toLowerCase().trim());
  const find = (re: RegExp, not?: RegExp) =>
    head.findIndex((h) => re.test(h) && !not?.test(h) && !isEmail(h));
  const email = find(
    /e-?mail|ইমেইল/,
    /type|status|subject|message|body|text|draft|ধরন|বিষয়|মেসেজ/,
  );
  const website = find(/web|url|domain|^site|ওয়েব|সাইট/);
  const phone = find(/phone|mobile|^tel|whatsapp|ফোন|মোবাইল/);
  const name = find(
    /name|client|company|agency|contact|নাম/,
    /mail|phone|web|site|domain/,
  );

  const subject = find(/subject|বিষয়/);
  const message = find(
    /message|body|draft|e-?mail text|মেসেজ|বার্তা/,
    /subject/,
  );

  if (email >= 0 || website >= 0) {
    return {
      columns: { website, name, email, phone, subject, message },
      hasHeader: true,
    };
  }

  const width = Math.max(0, ...rows.slice(0, 50).map((r) => r.length));
  const best = (test: (v: string) => boolean, taken: number[]) => {
    let col = -1;
    let top = 0;
    for (let c = 0; c < width; c++) {
      if (taken.includes(c)) continue;
      const hits = rows.slice(0, 50).filter((r) => test((r[c] ?? "").trim()));
      if (hits.length > top) {
        top = hits.length;
        col = c;
      }
    }
    return col;
  };
  const e = best(isEmail, []);
  const w = best(
    (v) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v),
    [e],
  );
  const p = best((v) => /^\+?[\d\s().-]{7,}$/.test(v), [e, w]);
  const n = best((v) => /\p{L}/u.test(v), [e, w, p]);
  return {
    columns: {
      website: w,
      name: n,
      email: e,
      phone: p,
      subject: -1,
      message: -1,
    },
    hasHeader: false,
  };
}

/** Reads CSV, or cells pasted from Excel (which arrive separated by tabs). */
export function parseTable(input: string): string[][] {
  const src = input.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0];
  const count = (c: string) => first.split(c).length;
  const sep = ["\t", ";", ","].reduce((a, b) => (count(b) > count(a) ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell.replace(/\r$/, ""));
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** A cell for a CSV file. The apostrophe stops Excel running a value as a formula. */
export function csvCell(v: string): string {
  const safe = /^[=@\t\r]|^[+-](?![\d\s().-]*$)/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}
