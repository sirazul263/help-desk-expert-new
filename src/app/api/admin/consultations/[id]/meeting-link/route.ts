import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { parseMeetingLink } from "@/lib/meetingLink";
import {
  MEETING_EMAIL_SUBJECT,
  meetingLogBody,
  sendMeetingLinkEmail,
} from "@/lib/consultationEmails";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const link = parseMeetingLink(body?.link);
  if (!link) {
    return NextResponse.json(
      { error: "Enter a full Google Meet or Zoom link." },
      { status: 422 },
    );
  }

  const consultation = await prisma.consultation.findUnique({ where: { id } });
  if (!consultation) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  let error: string | null = null;
  try {
    await sendMeetingLinkEmail(consultation, link);
  } catch (e) {
    error = (e as Error).message;
    console.error("Meeting link email failed:", error);
  }

  // The email has already gone (or failed) here, so a logging problem must not
  // look like a sending problem and lead to the client getting it twice.
  try {
    await prisma.sentEmail.create({
      data: {
        to: consultation.email,
        subject: MEETING_EMAIL_SUBJECT,
        body: meetingLogBody(id, link),
        sentBy: session.user.id,
        status: error ? "failed" : "sent",
        error,
      },
    });
  } catch (e) {
    console.error("Meeting link email was not logged:", e);
  }

  if (error) {
    return NextResponse.json(
      { error: "The email could not be sent. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ link, sentAt: new Date().toISOString() });
}
