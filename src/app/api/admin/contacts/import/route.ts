import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  ensureContactTables,
  getColumns,
  importContacts,
  planImport,
  saveDrafts,
} from "@/lib/contacts";
import { MAX_IMPORT_ROWS } from "@/lib/contactTypes";

/** With `check: true` this only counts what would happen. */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.rows) || !body.rows.length) {
    return NextResponse.json(
      { error: "No contacts found in the file." },
      { status: 422 },
    );
  }
  if (body.rows.length > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      { error: `You can upload up to ${MAX_IMPORT_ROWS} rows at a time.` },
      { status: 422 },
    );
  }

  await ensureContactTables();
  const plan = planImport(
    body.rows,
    await prisma.contact.findMany({
      select: { id: true, email: true, website: true },
    }),
    (await getColumns()).columns.map((c) => c.id),
  );
  const counts = {
    add: plan.add.length,
    existing: plan.existing,
    drafts:
      plan.drafts.size + plan.add.filter((c) => c.email && c.draft.text).length,
    badEmail: plan.badEmail,
    empty: plan.empty,
  };
  if (body.check === true || (!plan.add.length && !plan.drafts.size)) {
    return NextResponse.json(counts);
  }

  await saveDrafts(plan.drafts);
  if (!plan.add.length) return NextResponse.json({ ...counts, done: true });

  const { importId, count } = await importContacts(plan.add);
  return NextResponse.json({ ...counts, add: count, importId, done: true });
}

/** Takes back one upload. Contacts that have been used since then stay. */
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const importId = req.nextUrl.searchParams.get("id");
  if (!importId) {
    return NextResponse.json({ error: "Missing id" }, { status: 422 });
  }
  const { count } = await prisma.contact.deleteMany({
    where: { importId, status: "new", events: { none: {} } },
  });
  return NextResponse.json({ removed: count });
}
