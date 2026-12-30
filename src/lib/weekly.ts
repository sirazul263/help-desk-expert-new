import { prisma } from "@/lib/prisma";
import { STATUS_LABELS } from "@/lib/contactTypes";
import { bounds, Range } from "@/lib/ranges";

export interface Result {
  range: Range;
  emails: number;
  undelivered: number;
  replies: number;
  calls: number;
  deals: number;
}

/** What happened in each of these periods, which may overlap. */
export async function getResults(ranges: Range[]): Promise<Result[]> {
  const periods = ranges.map((range) => ({
    range,
    ...bounds(range),
    emails: 0,
    undelivered: 0,
    replied: new Set<string>(),
    calls: 0,
    won: new Set<string>(),
  }));
  const at = {
    gte: new Date(Math.min(...periods.map((p) => p.start.getTime()))),
    lt: new Date(Math.max(...periods.map((p) => p.end.getTime()))),
  };
  const [events, bookings] = await Promise.all([
    prisma.contactEvent.findMany({
      where: { at },
      select: { contactId: true, kind: true, text: true, ref: true, at: true },
    }),
    prisma.consultation.findMany({
      where: { createdAt: at },
      select: { createdAt: true },
    }),
  ]);
  const during = (when: Date) =>
    periods.filter((p) => when >= p.start && when < p.end);

  for (const e of events) {
    for (const p of during(e.at)) {
      if (e.kind === "email_out") p.emails++;
      if (e.kind === "bounce") p.undelivered++;
      if (e.kind === "email_in") p.replied.add(e.contactId);
      if (
        e.kind === "status" &&
        (e.ref?.startsWith("invoice:") ||
          (!e.ref && e.text === STATUS_LABELS.won))
      )
        p.won.add(e.contactId);
    }
  }
  for (const b of bookings) {
    for (const p of during(b.createdAt)) p.calls++;
  }
  return periods.map((p) => ({
    range: p.range,
    emails: p.emails,
    undelivered: p.undelivered,
    replies: p.replied.size,
    calls: p.calls,
    deals: p.won.size,
  }));
}
