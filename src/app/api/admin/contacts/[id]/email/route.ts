import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { MailboxError, sendToContact } from "@/lib/mailbox";

export const maxDuration = 60;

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
  const subject =
    typeof body?.subject === "string"
      ? body.subject.replace(/\s+/g, " ").trim().slice(0, 200)
      : "";
  const text =
    typeof body?.text === "string" ? body.text.trim().slice(0, 20_000) : "";
  if (!subject || !text) {
    return NextResponse.json(
      { error: "Write a subject and a message." },
      { status: 422 },
    );
  }

  await ensureContactTables();
  const contact = await prisma.contact.findUnique({ where: { id } });
  if (!contact?.email) {
    return NextResponse.json(
      { error: "This contact has no email address." },
      { status: 422 },
    );
  }

  try {
    await sendToContact(
      { ...contact, email: contact.email },
      subject,
      text,
      body.design === true,
    );
  } catch (e) {
    if (e instanceof MailboxError) {
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
    throw e;
  }

  return NextResponse.json(
    await prisma.contact.findUnique({
      where: { id },
      include: { events: { orderBy: { at: "desc" }, take: 200 } },
    }),
  );
}
