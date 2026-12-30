import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables, planImport, syncContacts } from "@/lib/contacts";
import { cleanContact, isEmail } from "@/lib/contactTypes";

const FIELDS = {
  id: true,
  website: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  lastContactAt: true,
};

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureContactTables();
  // The list is still worth showing if this step fails.
  await syncContacts().catch((e) => console.error("Contact sync failed:", e));

  return NextResponse.json(
    await prisma.contact.findMany({
      select: FIELDS,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const contact = cleanContact(await req.json().catch(() => null));
  if (!contact.email && !contact.website) {
    return NextResponse.json(
      { error: "ওয়েবসাইট বা ইমেইল, অন্তত একটা লিখুন।" },
      { status: 422 },
    );
  }
  if (contact.email && !isEmail(contact.email)) {
    return NextResponse.json(
      { error: "ইমেইল ঠিকানাটা ঠিক নেই।" },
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
      { error: "এই কনটাক্ট তালিকায় আগেই আছে।" },
      { status: 409 },
    );
  }

  return NextResponse.json(
    await prisma.contact.create({
      data: { ...contact, email: contact.email || null },
      select: FIELDS,
    }),
    { status: 201 },
  );
}
