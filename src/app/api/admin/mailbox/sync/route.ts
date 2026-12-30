import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prepareFollowUps } from "@/lib/templateStore";
import { ensureContactTables, syncContacts } from "@/lib/contacts";
import { getMailboxStatus, MailboxError, syncMailbox } from "@/lib/mailbox";

export const maxDuration = 60;

// Open admin pages ask for a check every two minutes.
const MIN_GAP_MS = 100 * 1000;

/** Bookings, invoices and emails sent elsewhere in the panel. */
const others = () =>
  syncContacts().catch((e) => {
    console.error("Contact sync failed:", e);
    return 0;
  });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ensureContactTables();
  if (req.nextUrl.searchParams.has("auto")) {
    const mailbox = await getMailboxStatus();
    const last = mailbox.checkedAt ? new Date(mailbox.checkedAt).getTime() : 0;
    if (Date.now() - last < MIN_GAP_MS) {
      return NextResponse.json({ added: 0, more: false, mailbox });
    }
    if (!mailbox.connected) {
      return NextResponse.json({
        added: await others(),
        more: false,
        mailbox,
      });
    }
  }
  try {
    const result = await syncMailbox();
    const added = result.added + (await others());
    const drafted = result.more
      ? 0
      : await prepareFollowUps().catch((e) => {
          console.error("Follow-ups could not be written:", e);
          return 0;
        });
    return NextResponse.json({
      added: added + drafted,
      more: result.more,
      mailbox: await getMailboxStatus(),
    });
  } catch (e) {
    if (e instanceof MailboxError) {
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
    throw e;
  }
}
