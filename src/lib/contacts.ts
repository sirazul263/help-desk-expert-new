import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import type { DraftChange } from "@/lib/changeText";
import {
  cleanContact,
  cleanDraft,
  cleanExtra,
  ContactFields,
  ContactStatus,
  Draft,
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
  `ALTER TABLE "contacts"
    ADD COLUMN IF NOT EXISTS "draft_subject" TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS "draft_text" TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS "draft_at" TIMESTAMP(3)`,
  `ALTER TABLE "contacts"
    ADD COLUMN IF NOT EXISTS "scheduled_at" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "schedule_note" TEXT NOT NULL DEFAULT ''`,
  `CREATE TABLE IF NOT EXISTS "email_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "contact_settings" (
    "id" TEXT NOT NULL,
    "follow_up_template_id" TEXT,
    "follow_up_days" INTEGER NOT NULL DEFAULT 5,
    CONSTRAINT "contact_settings_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "follow_up_at" TIMESTAMP(3)`,
  `ALTER TABLE "contacts"
    ADD COLUMN IF NOT EXISTS "undelivered_at" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "undelivered_note" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "email_templates"
    ADD COLUMN IF NOT EXISTS "design" BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE "contacts"
    ADD COLUMN IF NOT EXISTS "draft_design" BOOLEAN NOT NULL DEFAULT false`,
];
const UP_TO_DATE = `SELECT 1 FROM information_schema.columns
  WHERE table_schema = current_schema()
    AND table_name = 'contacts' AND column_name = 'draft_design'`;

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
  draftAt: true,
  followUpAt: true,
  undeliveredAt: true,
  undeliveredNote: true,
  scheduledAt: true,
  scheduleNote: true,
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
export async function syncContacts(): Promise<number> {
  const contacts = await prisma.contact.findMany({
    where: { email: { not: null } },
    select: { id: true, email: true, status: true, lastContactAt: true },
  });
  if (!contacts.length) return 0;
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

  let changed = 0;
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
    changed++;
  }
  return changed;
}

export type ImportRow = ContactFields & {
  extra: Record<string, string>;
  draft: Draft;
};

/** How an unsent email is saved with a contact. An empty one removes it. */
export const NO_DRAFT: Draft = { subject: "", text: "", design: false };

export function draftData({ subject, text, design }: Draft) {
  return {
    draftSubject: subject,
    draftText: text,
    draftDesign: design,
    draftAt: subject || text ? new Date() : null,
    // A changed email has to be scheduled again.
    scheduledAt: null,
    scheduleNote: "",
  };
}

export interface ImportPlan {
  add: ImportRow[];
  /** Emails written for contacts that are already listed, by contact id. */
  drafts: Map<string, Draft>;
  existing: number;
  badEmail: number;
  empty: number;
}

/** Sorts uploaded rows into new, already listed and unusable. */
export function planImport(
  rows: unknown[],
  current: { id?: string; email: string | null; website: string }[],
  columnIds: string[] = [],
): ImportPlan {
  const emails = new Set(current.map((c) => c.email).filter(Boolean));
  const sites = new Set(current.map((c) => c.website).filter(Boolean));
  const plan: ImportPlan = {
    add: [],
    drafts: new Map(),
    existing: 0,
    badEmail: 0,
    empty: 0,
  };
  for (const raw of rows) {
    const c = {
      ...cleanContact(raw),
      extra: cleanExtra((raw as { extra?: unknown } | null)?.extra, columnIds),
      draft: cleanDraft((raw as { draft?: unknown } | null)?.draft),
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
      const listed = current.find((x) =>
        c.email ? x.email === c.email : x.email && x.website === c.website,
      );
      if (c.draft.text && listed?.id) plan.drafts.set(listed.id, c.draft);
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
    data: add.map(({ draft, ...c }) => ({
      ...c,
      ...draftData(c.email && draft.text ? draft : NO_DRAFT),
      email: c.email || null,
      importId,
    })),
    skipDuplicates: true,
  });
  return { importId, count };
}

export async function saveDrafts(drafts: Map<string, Draft>) {
  const all = [...drafts];
  for (let i = 0; i < all.length; i += 50) {
    await prisma.$transaction(
      all
        .slice(i, i + 50)
        .map(([id, draft]) =>
          prisma.contact.updateMany({ where: { id }, data: draftData(draft) }),
        ),
    );
  }
}

/**
 * Changes the words of unsent emails and leaves their schedule alone. One that
 * was edited or sent in the meantime is skipped.
 */
export async function rewriteDrafts(changes: DraftChange[]): Promise<number> {
  let changed = 0;
  for (let i = 0; i < changes.length; i += 50) {
    const done = await prisma.$transaction(
      changes.slice(i, i + 50).map(({ id, was, now }) =>
        prisma.contact.updateMany({
          where: {
            id,
            draftAt: { not: null },
            draftSubject: was.subject,
            draftText: was.text,
          },
          data: { draftSubject: now.subject, draftText: now.text },
        }),
      ),
    );
    for (const { count } of done) changed += count;
  }
  return changed;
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
      data: {
        status,
        ...(contacted ? { lastContactAt: new Date() } : {}),
        ...(status === "lost" ? { scheduledAt: null } : {}),
      },
    }),
  ]);
}
