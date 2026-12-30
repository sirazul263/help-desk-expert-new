import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { draftData, ensureContactTables } from "@/lib/contacts";

/** Deletes the unsent emails of these contacts: `{ids}`. Scheduled ones stay. */
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const ids = (Array.isArray(body?.ids) ? body.ids : []).map(String);
  await ensureContactTables();
  const { count } = await prisma.contact.updateMany({
    where: { id: { in: ids }, draftAt: { not: null }, scheduledAt: null },
    data: draftData({ subject: "", text: "" }),
  });
  return NextResponse.json({ deleted: count });
}
