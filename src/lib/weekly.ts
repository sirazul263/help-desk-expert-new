import { prisma } from "@/lib/prisma";
import { STATUS_LABELS } from "@/lib/contactTypes";

export interface Week {
  start: Date;
  emails: number;
  undelivered: number;
  replies: number;
  calls: number;
  deals: number;
}

const DAY = 24 * 60 * 60 * 1000;
// Weeks run from Monday to Sunday in Bangladesh, which has no summer time.
const OFFSET = 6 * 60 * 60 * 1000;

export function weekStart(at: Date): Date {
  const local = new Date(at.getTime() + OFFSET);
  const midnight = Math.floor(local.getTime() / DAY) * DAY;
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  return new Date(midnight - sinceMonday * DAY - OFFSET);
}

/** What happened in each of the last weeks, newest first. */
export async function getWeeks(count = 8): Promise<Week[]> {
  const first = weekStart(new Date()).getTime();
  const weeks = Array.from({ length: count }, (_, i) => ({
    start: new Date(first - i * 7 * DAY),
    emails: 0,
    undelivered: 0,
    replied: new Set<string>(),
    calls: 0,
    won: new Set<string>(),
  }));
  const since = weeks[count - 1].start;
  const [events, bookings] = await Promise.all([
    prisma.contactEvent.findMany({
      where: { at: { gte: since } },
      select: { contactId: true, kind: true, text: true, ref: true, at: true },
    }),
    prisma.consultation.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);
  const weekOf = (at: Date) =>
    weeks.find(
      (w) => at >= w.start && at.getTime() < w.start.getTime() + 7 * DAY,
    );

  for (const e of events) {
    const week = weekOf(e.at);
    if (!week) continue;
    if (e.kind === "email_out") week.emails++;
    if (e.kind === "bounce") week.undelivered++;
    if (e.kind === "email_in") week.replied.add(e.contactId);
    if (
      e.kind === "status" &&
      (e.ref?.startsWith("invoice:") ||
        (!e.ref && e.text === STATUS_LABELS.won))
    )
      week.won.add(e.contactId);
  }
  for (const b of bookings) {
    const week = weekOf(b.createdAt);
    if (week) week.calls++;
  }
  return weeks.map((w) => ({
    start: w.start,
    emails: w.emails,
    undelivered: w.undelivered,
    replies: w.replied.size,
    calls: w.calls,
    deals: w.won.size,
  }));
}
