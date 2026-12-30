import { prisma } from "@/lib/prisma";
import { draftData, getColumns } from "@/lib/contacts";
import { Draft } from "@/lib/contactTypes";
import { fillTemplate, FollowUp } from "@/lib/templates";

const SETTINGS = { id: "contacts" };
const DAY = 24 * 60 * 60 * 1000;

export async function getTemplates() {
  return prisma.emailTemplate.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, name: true, subject: true, text: true, design: true },
  });
}

export async function getFollowUp(): Promise<FollowUp> {
  const row = await prisma.contactSetting.findUnique({ where: SETTINGS });
  return {
    templateId: row?.followUpTemplateId ?? null,
    days: row?.followUpDays ?? 5,
  };
}

export async function saveFollowUp({ templateId, days }: FollowUp) {
  const data = { followUpTemplateId: templateId, followUpDays: days };
  await prisma.contactSetting.upsert({
    where: SETTINGS,
    create: { ...SETTINGS, ...data },
    update: data,
  });
}

/** Writes a draft from a template for each chosen contact that can have one. */
export async function draftFromTemplate(
  templateId: string,
  ids: string[],
  check: boolean,
) {
  const [template, { columns }, contacts] = await Promise.all([
    prisma.emailTemplate.findUnique({ where: { id: templateId } }),
    getColumns(),
    prisma.contact.findMany({
      where: { id: { in: ids } },
      include: {
        events: {
          where: { kind: "email_out" },
          orderBy: { at: "desc" },
          take: 1,
          select: { subject: true },
        },
      },
    }),
  ]);
  if (!template) return null;

  const skipped = { noEmail: 0, hasDraft: 0, replied: 0, undelivered: 0 };
  const missing: Record<string, number> = {};
  let emailed = 0;
  const ready: (Draft & { id: string; label: string })[] = [];
  for (const c of contacts) {
    if (!c.email) skipped.noEmail++;
    else if (c.draftAt) skipped.hasDraft++;
    else if (c.undeliveredAt) skipped.undelivered++;
    else if (c.newReplyAt) skipped.replied++;
    else {
      const extra = (c.extra ?? {}) as Record<string, string>;
      const filled = fillTemplate(
        template,
        { ...c, extra },
        columns,
        c.events[0]?.subject,
      );
      if (filled.missing.length) {
        for (const m of filled.missing) missing[m] = (missing[m] ?? 0) + 1;
      } else {
        if (c.events.length) emailed++;
        ready.push({
          id: c.id,
          label: c.website || c.email,
          subject: filled.subject,
          text: filled.text,
          design: filled.design,
        });
      }
    }
  }
  if (!check) {
    for (let i = 0; i < ready.length; i += 50) {
      await prisma.$transaction(
        ready.slice(i, i + 50).map((r) =>
          prisma.contact.updateMany({
            where: { id: r.id, draftAt: null },
            data: draftData(r),
          }),
        ),
      );
    }
  }
  return {
    ready: ready.length,
    emailed,
    example: ready[0] ?? null,
    skipped,
    missing,
  };
}

/**
 * Writes one follow-up, as a draft, for people who got one email and have not
 * answered. Call it right after reading the mailbox, so replies are known.
 */
export async function prepareFollowUps(): Promise<number> {
  const { templateId, days } = await getFollowUp();
  if (!templateId) return 0;
  const [template, { columns }, contacts] = await Promise.all([
    prisma.emailTemplate.findUnique({ where: { id: templateId } }),
    getColumns(),
    prisma.contact.findMany({
      where: {
        status: "emailed",
        email: { not: null },
        draftAt: null,
        followUpAt: null,
        newReplyAt: null,
        undeliveredAt: null,
      },
      include: {
        events: {
          where: { kind: "email_out" },
          orderBy: { at: "desc" },
          take: 2,
          select: { subject: true, at: true },
        },
      },
    }),
  ]);
  if (!template) return 0;

  let made = 0;
  for (const c of contacts) {
    const [last, earlier] = c.events;
    if (!last || earlier || Date.now() - last.at.getTime() < days * DAY)
      continue;
    const extra = (c.extra ?? {}) as Record<string, string>;
    const filled = fillTemplate(
      template,
      { ...c, extra },
      columns,
      last.subject,
    );
    if (filled.missing.length) continue;
    const data = draftData(filled);
    const { count } = await prisma.contact.updateMany({
      where: { id: c.id, draftAt: null, followUpAt: null },
      data: { ...data, followUpAt: data.draftAt },
    });
    made += count;
    // The rest is picked up by the next check.
    if (made >= 100) break;
  }
  return made;
}
