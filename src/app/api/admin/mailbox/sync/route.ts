import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { getMailboxStatus, MailboxError, syncMailbox } from "@/lib/mailbox";

export const maxDuration = 60;

export async function POST() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureContactTables();
  try {
    const result = await syncMailbox();
    return NextResponse.json({ ...result, mailbox: await getMailboxStatus() });
  } catch (e) {
    if (e instanceof MailboxError) {
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
    throw e;
  }
}
