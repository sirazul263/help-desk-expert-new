import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  cleanContact,
  cleanExtra,
  ContactFields,
  ContactStatus,
  HIDEABLE,
  Hideable,
  isEmail,
  STATUS_LABELS,
} from "@/lib/contactTypes";

// The live build does not run migrations, so the tables are added here.
// Every statement only adds something, and does nothing once it is there.
const TABLES = [
  `CREATE TABLE IF NOT EXISTS "contacts" (
    "id" TEXT NOT NULL,
    "website" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL DEFAULT '',
    "email" TEXT,
    "phone" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'new',
    "extra" JSONB NOT NULL DEFAULT '{}',
    "last_contact_at" TIMESTAMP(3),
    "import_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "contacts_email_key" ON "contacts"("email")`,
  `CREATE INDEX IF NOT EXISTS "contacts_status_idx" ON "contacts"("status")`,
  `CREATE INDEX IF NOT EXISTS "contacts_import_id_idx" ON "contacts"("import_id")`,
  `CREATE TABLE IF NOT EXISTS "contact_events" (
    "id" TEXT NOT NULL,
    "contact_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT '',
    "text" TEXT NOT NULL,
    "auto" BOOLEAN NOT NULL DEFAULT false,
    "ref" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "contact_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "contact_events_contact_id_fkey" FOREIGN KEY ("contact_id")
      REFERENCES "contacts"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "contact_events_ref_key" ON "contact_events"("ref")`,
  `CREATE INDEX IF NOT EXISTS "contact_events_contact_id_idx" ON "contact_events"("contact_id")`,
  `CREATE TABLE IF NOT EXISTS "contact_columns" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "contact_columns_pkey" PRIMARY KEY ("id")
  )`,
  // Keep the newest change last: finding it means everything above is there.
  `ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "new_reply_at" TIMESTAMP(3)`,
];
const UP_TO_DATE = `SELECT 1 FROM information_schema.columns
  WHERE table_schema = current_schema()
    AND table_name = 'contacts' AND column_name = 'new_reply_at'`;

let ready: Promise<void> | null = null;

export function ensureContactTables(): Promise<void> {
  ready ??= (async () => {
    const there = await prisma.$queryRawUnsafe<unknown[]>(UP_TO_DATE);
    if (there.length) return;
    const run = async () => {
      for (const sql of TABLES) await prisma.$executeRawUnsafe(sql);
    };
    // Two requests creating the same table at once can clash; the second try finds it there.
    await run().catch(run);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export const CONTACT_SELECT = {
  id: true,
  website: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  lastContactAt: true,
  newReplyAt: true,
  extra: true,
};

export async function getColumns() {
  const rows = await prisma.contactColumn.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return {
    columns: rows
      .filter((r) => !(r.id in HIDEABLE))
      .map(({ id, name }) => ({ id, name })),
    hidden: rows
      .filter((r) => r.id in HIDEABLE && r.hidden)
      .map((r) => r.id as Hideable),
  };
}

const RANK: Record<ContactStatus, number> = {
  new: 0,
  emailed: 1,
  called: 2,
  replied: 3,
  talking: 4,
  booked: 5,
  won: 6,
  lost: 0,
};

/** An automatic change never moves a contact backwards or reopens one marked lost by email. */
export function nextStatus(
  now: ContactStatus,
  auto: "emailed" | "replied" | "booked" | "won",
): ContactStatus {
  if (now === "lost" && auto === "emailed") return now;
  return RANK[auto] > RANK[now] ? auto : now;
}

/** Picks up emails sent from this panel, bookings and invoices for people on the list. */
export async function syncContacts(): Promise<void> {
  const contacts = await prisma.contact.findMany({
    where: { email: { not: null } },
    select: { id: true, email: true, status: true, lastContactAt: true },
  });
  if (!contacts.length) return;
  const byEmail = new Map(contacts.map((c) => [c.email as string, c]));
  const emails = [...byEmail.keys()];

  const [mails, bookings, invoices, done] = await Promise.all([
    prisma.sentEmail.findMany({
      where: { status: "sent", to: { in: emails, mode: "insensitive" } },
      select: { id: true, to: true, subject: true, sentAt: true },
    }),
    prisma.consultation.findMany({
      where: { email: { in: emails, mode: "insensitive" } },
      select: { id: true, email: true, date: true, createdAt: true },
    }),
    prisma.invoice.findMany({
      where: {
        status: { not: "Draft" },
        client: { email: { in: emails, mode: "insensitive" } },
      },
      select: {
        id: true,
        num: true,
        createdAt: true,
        client: { select: { email: true } },
      },
    }),
    prisma.contactEvent.findMany({
      where: { ref: { not: null } },
      select: { ref: true },
    }),
  ]);

  const seen = new Set(done.map((d) => d.ref));
  const news = [
    ...mails.map((m) => ({
      ref: `mail:${m.id}`,
      email: m.to,
      to: "emailed" as const,
      text: `Email sent: ${m.subject}`,
      at: m.sentAt,
    })),
    ...bookings.map((b) => ({
      ref: `booking:${b.id}`,
      email: b.email,
      to: "booked" as const,
      text: `Booked a call on the website for ${b.date}`,
      at: b.createdAt,
    })),
    ...invoices.map((i) => ({
      ref: `invoice:${i.id}`,
      email: i.client.email,
      to: "won" as const,
      text: `Invoice created: ${i.num}`,
      at: i.createdAt,
    })),
  ]
    .filter((n) => !seen.has(n.ref))
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  for (const n of news) {
    const c = byEmail.get(n.email.trim().toLowerCase());
    if (!c) continue;
    const status = nextStatus(c.status as ContactStatus, n.to);
    const lastContactAt =
      c.lastContactAt && c.lastContactAt > n.at ? c.lastContactAt : n.at;
    await prisma.$transaction([
      prisma.contactEvent.create({
        data: {
          contactId: c.id,
          kind: "status",
          text: n.text,
          auto: true,
          ref: n.ref,
          at: n.at,
        },
      }),
      prisma.contact.update({
        where: { id: c.id },
        data: { status, lastContactAt },
      }),
    ]);
    c.status = status;
    c.lastContactAt = lastContactAt;
  }
}

export type ImportRow = ContactFields & { extra: Record<string, string> };

export interface ImportPlan {
  add: ImportRow[];
  existing: number;
  badEmail: number;
  empty: number;
}

/** Sorts uploaded rows into new, already listed and unusable. */
export function planImport(
  rows: unknown[],
  current: { email: string | null; website: string }[],
  columnIds: string[] = [],
): ImportPlan {
  const emails = new Set(current.map((c) => c.email).filter(Boolean));
  const sites = new Set(current.map((c) => c.website).filter(Boolean));
  const plan: ImportPlan = { add: [], existing: 0, badEmail: 0, empty: 0 };
  for (const raw of rows) {
    const c = {
      ...cleanContact(raw),
      extra: cleanExtra((raw as { extra?: unknown } | null)?.extra, columnIds),
    };
    if (c.email && !isEmail(c.email)) {
      plan.badEmail++;
      c.email = "";
    }
    if (!c.email && !c.website) {
      plan.empty++;
      continue;
    }
    if (c.email ? emails.has(c.email) : sites.has(c.website)) {
      plan.existing++;
      continue;
    }
    if (c.email) emails.add(c.email);
    if (c.website) sites.add(c.website);
    plan.add.push(c);
  }
  return plan;
}

export async function importContacts(add: ImportRow[]) {
  const importId = randomUUID();
  const { count } = await prisma.contact.createMany({
    data: add.map((c) => ({ ...c, email: c.email || null, importId })),
    skipDuplicates: true,
  });
  return { importId, count };
}

export async function logStatus(
  id: string,
  status: ContactStatus,
): Promise<void> {
  const contacted = status !== "new" && status !== "lost";
  await prisma.$transaction([
    prisma.contactEvent.create({
      data: { contactId: id, kind: "status", text: STATUS_LABELS[status] },
    }),
    prisma.contact.update({
      where: { id },
      data: { status, ...(contacted ? { lastContactAt: new Date() } : {}) },
    }),
  ]);
}
