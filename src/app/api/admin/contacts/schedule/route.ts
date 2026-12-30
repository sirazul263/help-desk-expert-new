import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { getMailboxStatus } from "@/lib/mailbox";
import { scheduleEmails } from "@/lib/scheduledEmail";

async function isAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });

/** Schedules the saved drafts of these contacts: `{items: [{id, at}]}`. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return forbidden();
  const body = await req.json().catch(() => null);
  const items = (Array.isArray(body?.items) ? body.items : [])
    .slice(0, 5000)
    .map((i: { id?: unknown; at?: unknown } | null) => ({
      id: String(i?.id ?? ""),
      at: new Date(String(i?.at ?? "")),
    }))
    .filter((i: { id: string; at: Date }) => i.id && !isNaN(i.at.getTime()));
  if (!items.length) {
    return NextResponse.json({ error: "Choose a time." }, { status: 422 });
  }
  await ensureContactTables();
  if (!(await getMailboxStatus()).connected) {
    return NextResponse.json(
      { error: "Connect Private Email first." },
      { status: 422 },
    );
  }
  const scheduled = await scheduleEmails(items);
  if (!scheduled) {
    return NextResponse.json(
      {
        error:
          "Nothing was scheduled. Each email needs a subject, a message and a time that has not passed.",
      },
      { status: 422 },
    );
  }
  return NextResponse.json({ scheduled });
}

/** Takes contacts off the schedule: `{ids}`. The drafts stay. */
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return forbidden();
  const body = await req.json().catch(() => null);
  const ids = (Array.isArray(body?.ids) ? body.ids : []).map(String);
  await ensureContactTables();
  const { count } = await prisma.contact.updateMany({
    where: { id: { in: ids }, scheduledAt: { not: null } },
    data: { scheduledAt: null, scheduleNote: "" },
  });
  return NextResponse.json({ stopped: count });
}
