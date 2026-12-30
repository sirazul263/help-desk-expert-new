import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  CONTACT_SELECT,
  ensureContactTables,
  getColumns,
  planImport,
  syncContacts,
} from "@/lib/contacts";
import { getMailboxStatus } from "@/lib/mailbox";
import { cleanContact, isEmail } from "@/lib/contactTypes";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureContactTables();
  // The list is still worth showing if this step fails.
  await syncContacts().catch((e) => console.error("Contact sync failed:", e));

  const [contacts, columns, mailbox] = await Promise.all([
    prisma.contact.findMany({
      select: CONTACT_SELECT,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    getColumns(),
    getMailboxStatus(),
  ]);
  return NextResponse.json({ contacts, ...columns, mailbox });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const contact = cleanContact(await req.json().catch(() => null));
  if (!contact.email && !contact.website) {
    return NextResponse.json(
      { error: "Enter a website or an email." },
      { status: 422 },
    );
  }
  if (contact.email && !isEmail(contact.email)) {
    return NextResponse.json(
      { error: "That email address doesn't look right." },
      { status: 422 },
    );
  }

  await ensureContactTables();
  const same = await prisma.contact.findMany({
    where: contact.email
      ? { email: contact.email }
      : { website: contact.website },
    select: { email: true, website: true },
  });
  if (planImport([contact], same).existing) {
    return NextResponse.json(
      { error: "This contact is already on the list." },
      { status: 409 },
    );
  }

  return NextResponse.json(
    await prisma.contact.create({
      data: { ...contact, email: contact.email || null },
      select: CONTACT_SELECT,
    }),
    { status: 201 },
  );
}

/** Deletes the chosen contacts with their history. */
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const ids: unknown[] = Array.isArray(body?.ids) ? body.ids : [];
  if (!ids.length || !ids.every((id) => typeof id === "string")) {
    return NextResponse.json({ error: "Choose contacts first." }, { status: 422 });
  }
  const { count } = await prisma.contact.deleteMany({
    where: { id: { in: ids as string[] } },
  });
  return NextResponse.json({ removed: count });
}
