import { prisma } from "@/lib/prisma";
import { ensureContactTables } from "@/lib/contacts";
import {
  getMailboxStatus,
  MailboxError,
  sendToContact,
  syncMailbox,
} from "@/lib/mailbox";

// One run has to finish well within the time a request may take.
const MAX_PER_RUN = 10;
const TIME_FOR_SENDING_MS = 35 * 1000;
// After a long break in the clock, an old email should not go out at night.
const TOO_LATE_MS = 3 * 60 * 60 * 1000;
const YEAR_MS = 366 * 24 * 60 * 60 * 1000;

const STOPPED = { scheduledAt: null };

/** Sends what is due. Safe to call at any time and by several callers at once. */
export async function sendDueEmails() {
  await ensureContactTables();
  const now = new Date();
  const isDue = { scheduledAt: { lte: now } };
  if (!(await prisma.contact.findFirst({ where: isDue, select: { id: true } })))
    return { sent: 0, failed: 0 };

  if (!(await getMailboxStatus()).connected) {
    const { count } = await prisma.contact.updateMany({
      where: isDue,
      data: { ...STOPPED, scheduleNote: "Private Email is not connected." },
    });
    return { sent: 0, failed: count };
  }

  // Someone who has replied in the meantime does not get the email. If the
  // mailbox can't be read now, everything waits for the next run.
  try {
    for (let i = 0; i < 3 && (await syncMailbox()).more; i++);
  } catch (e) {
    if (e instanceof MailboxError) {
      const { count } = await prisma.contact.updateMany({
        where: { scheduledAt: { lte: new Date(now.getTime() - TOO_LATE_MS) } },
        data: { ...STOPPED, scheduleNote: e.message },
      });
      return { sent: 0, failed: count };
    }
    throw e;
  }

  const due = await prisma.contact.findMany({
    where: isDue,
    orderBy: { scheduledAt: "asc" },
    take: MAX_PER_RUN,
  });
  let sent = 0;
  let failed = 0;
  for (const c of due) {
    const at = c.scheduledAt;
    if (!at || Date.now() - now.getTime() > TIME_FOR_SENDING_MS) break;
    // Whoever takes it off the schedule sends it, so it can't go out twice.
    const mine = await prisma.contact.updateMany({
      where: { id: c.id, scheduledAt: at },
      data: STOPPED,
    });
    if (!mine.count) continue;

    let problem = "";
    if (now.getTime() - at.getTime() > TOO_LATE_MS) {
      problem = "It could not go out on time.";
    } else if (!c.email || !c.draftSubject || !c.draftText) {
      problem = "The address, subject or message is missing.";
    } else {
      try {
        await sendToContact(
          { ...c, email: c.email },
          c.draftSubject,
          c.draftText,
          c.draftDesign,
        );
        sent++;
      } catch (e) {
        if (!(e instanceof MailboxError)) console.error("Send failed:", e);
        problem =
          e instanceof MailboxError
            ? e.message
            : "Something went wrong. Check your Sent folder first.";
      }
    }
    if (problem) {
      failed++;
      await prisma.contact.updateMany({
        where: { id: c.id },
        data: { scheduleNote: problem },
      });
    }
  }
  return { sent, failed };
}

/** Puts written emails on the schedule. Returns how many could be. */
export async function scheduleEmails(items: { id: string; at: Date }[]) {
  const now = Date.now();
  const rows = await prisma.contact.findMany({
    where: { id: { in: items.map((i) => i.id) } },
    select: { id: true, email: true, draftSubject: true, draftText: true },
  });
  const complete = new Set(
    rows
      .filter((r) => r.email && r.draftSubject && r.draftText)
      .map((r) => r.id),
  );
  const ready = items.filter(
    ({ id, at }) =>
      complete.has(id) &&
      at.getTime() > now - 60_000 &&
      at.getTime() < now + YEAR_MS,
  );
  for (let i = 0; i < ready.length; i += 50) {
    await prisma.$transaction(
      ready.slice(i, i + 50).map(({ id, at }) =>
        prisma.contact.updateMany({
          where: { id },
          data: { scheduledAt: at, scheduleNote: "" },
        }),
      ),
    );
  }
  return ready.length;
}
