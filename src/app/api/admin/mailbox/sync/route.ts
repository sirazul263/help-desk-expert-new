import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { getMailboxStatus, MailboxError, syncMailbox } from "@/lib/mailbox";

export const maxDuration = 60;

// Open admin pages ask for a check every two minutes.
const MIN_GAP_MS = 100 * 1000;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureContactTables();
  if (req.nextUrl.searchParams.has("auto")) {
    const mailbox = await getMailboxStatus();
    const last = mailbox.checkedAt ? new Date(mailbox.checkedAt).getTime() : 0;
    if (!mailbox.connected || Date.now() - last < MIN_GAP_MS) {
      return NextResponse.json({ added: 0, more: false, mailbox });
    }
  }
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
