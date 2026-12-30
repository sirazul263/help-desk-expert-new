import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  draftData,
  ensureContactTables,
  getColumns,
  logStatus,
} from "@/lib/contacts";
import { scheduleEmails } from "@/lib/scheduledEmail";
import {
  cleanContact,
  cleanDraft,
  cleanExtra,
  isContactStatus,
  isEmail,
} from "@/lib/contactTypes";

type Context = { params: Promise<{ id: string }> };

async function isAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });

/** The contact with its history, newest first. */
const load = (id: string) =>
  prisma.contact.findUnique({
    where: { id },
    include: { events: { orderBy: { at: "desc" }, take: 200 } },
  });

export async function GET(_req: NextRequest, { params }: Context) {
  if (!(await isAdmin())) return forbidden();
  await ensureContactTables();
  const contact = await load((await params).id);
  return contact
    ? NextResponse.json(contact)
    : NextResponse.json({ error: "Contact not found." }, { status: 404 });
}

export async function PATCH(req: NextRequest, { params }: Context) {
  if (!(await isAdmin())) return forbidden();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  await ensureContactTables();

  if (!(await prisma.contact.findUnique({ where: { id } }))) {
    return NextResponse.json({ error: "Contact not found." }, { status: 404 });
  }

  const read = typeof body?.read === "string" ? new Date(body.read) : null;
  if (read && !isNaN(read.getTime())) {
    // A reply that came in after the page was opened stays new.
    await prisma.contact.updateMany({
      where: { id, newReplyAt: { lte: read } },
      data: { newReplyAt: null },
    });
  } else if (isContactStatus(body?.status)) {
    await logStatus(id, body.status);
  } else if (body && "schedule" in body) {
    const at = body.schedule === null ? null : new Date(String(body.schedule));
    if (at && !isNaN(at.getTime())) {
      if (!(await scheduleEmails([{ id, at }]))) {
        return NextResponse.json(
          {
            error:
              "The email needs a subject, a message and a time that has not passed.",
          },
          { status: 422 },
        );
      }
    } else {
      await prisma.contact.update({
        where: { id },
        data: { scheduledAt: null, scheduleNote: "" },
      });
    }
  } else if (body?.draft) {
    await prisma.contact.update({
      where: { id },
      data: draftData(cleanDraft(body.draft)),
    });
  } else if (typeof body?.note === "string" && body.note.trim()) {
    await prisma.contactEvent.create({
      data: {
        contactId: id,
        kind: "note",
        text: body.note.trim().slice(0, 5000),
      },
    });
  } else if (body?.details) {
    const details = cleanContact(body.details);
    if (!details.email && !details.website) {
      return NextResponse.json(
        { error: "Enter a website or an email." },
        { status: 422 },
      );
    }
    if (details.email && !isEmail(details.email)) {
      return NextResponse.json(
        { error: "That email address doesn't look right." },
        { status: 422 },
      );
    }
    const taken =
      details.email &&
      (await prisma.contact.findFirst({
        where: { email: details.email, id: { not: id } },
      }));
    if (taken) {
      return NextResponse.json(
        { error: "Another contact has this email." },
        { status: 409 },
      );
    }
    const [{ columns }, before] = await Promise.all([
      getColumns(),
      prisma.contact.findUnique({ where: { id }, select: { email: true } }),
    ]);
    await prisma.contact.update({
      where: { id },
      data: {
        ...details,
        email: details.email || null,
        // A corrected address starts with a clean slate.
        ...((before?.email ?? "") !== details.email
          ? { undeliveredAt: null, undeliveredNote: "" }
          : {}),
        extra: cleanExtra(
          body.details.extra,
          columns.map((c) => c.id),
        ),
      },
    });
  } else {
    return NextResponse.json({ error: "Nothing to change" }, { status: 422 });
  }

  return NextResponse.json(await load(id));
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  if (!(await isAdmin())) return forbidden();
  await prisma.contact.deleteMany({ where: { id: (await params).id } });
  return NextResponse.json({ ok: true });
}
