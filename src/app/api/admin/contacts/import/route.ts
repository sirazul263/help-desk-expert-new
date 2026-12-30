import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  ensureContactTables,
  importContacts,
  planImport,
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
      { error: "ফাইলে কোনো কনটাক্ট পাওয়া যায়নি।" },
      { status: 422 },
    );
  }
  if (body.rows.length > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      { error: `একবারে সর্বোচ্চ ${MAX_IMPORT_ROWS}টা সারি তোলা যায়।` },
      { status: 422 },
    );
  }

  await ensureContactTables();
  const plan = planImport(
    body.rows,
    await prisma.contact.findMany({ select: { email: true, website: true } }),
  );
  const counts = {
    add: plan.add.length,
    existing: plan.existing,
    badEmail: plan.badEmail,
    empty: plan.empty,
  };
  if (body.check === true || !plan.add.length) return NextResponse.json(counts);

  const { importId, count } = await importContacts(plan.add);
  return NextResponse.json({ ...counts, add: count, importId });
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
