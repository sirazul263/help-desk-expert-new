import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { MEETING_EMAIL_SUBJECT, readMeetingLog } from "@/lib/consultationEmails";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [consultations, emails] = await Promise.all([
    prisma.consultation.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.sentEmail.findMany({
      where: { subject: MEETING_EMAIL_SUBJECT, status: "sent" },
      orderBy: { sentAt: "asc" },
      select: { body: true, sentAt: true },
    }),
  ]);

  // Oldest first, so the latest link for each booking wins.
  const meetings = new Map<string, { link: string; sentAt: Date }>();
  for (const { body, sentAt } of emails) {
    const log = readMeetingLog(body);
    if (log) meetings.set(log.id, { link: log.link, sentAt });
  }

  return NextResponse.json(
    consultations.map((c) => ({ ...c, meeting: meetings.get(c.id) ?? null })),
  );
}
