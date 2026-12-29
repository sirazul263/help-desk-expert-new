import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { appointmentStart } from "@/lib/appointment";
import { createMeetLink, GoogleMeetError } from "@/lib/googleMeet";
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
  const create = body?.create === true;
  let link = create ? null : parseMeetingLink(body?.link);
  if (!create && !link) {
    return NextResponse.json(
      { error: "Enter a full Google Meet or Zoom link." },
      { status: 422 },
    );
  }

  const consultation = await prisma.consultation.findUnique({ where: { id } });
  if (!consultation) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (!link) {
    const { firstName, lastName, company, email, date, time, timezone } =
      consultation;
    const start = appointmentStart(date, time, timezone);
    if (!start) {
      return NextResponse.json(
        { error: "The booking time can't be read. Paste a link instead." },
        { status: 422 },
      );
    }
    try {
      link = await createMeetLink({
        title: `HelpDeskXpert call: ${firstName} ${lastName} (${company})`,
        description: `Client: ${email}\nBooked for: ${date}, ${time}, ${timezone}`,
        start,
      });
    } catch (e) {
      const known = e instanceof GoogleMeetError;
      if (!known) console.error("Meet link failed:", (e as Error).message);
      return NextResponse.json(
        {
          error: known
            ? e.message
            : "Could not reach Google. Try again, or paste a link.",
        },
        { status: 502 },
      );
    }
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
      // The link is returned so a retry reuses it instead of making another call.
      { error: "The email could not be sent. Please try again.", link },
      { status: 502 },
    );
  }

  return NextResponse.json({ link, sentAt: new Date().toISOString() });
}
