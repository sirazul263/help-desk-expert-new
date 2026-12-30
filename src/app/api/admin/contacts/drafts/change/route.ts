import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables, rewriteDrafts } from "@/lib/contacts";
import { changeText, DraftChange, oneLineEnd } from "@/lib/changeText";

const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Replaces the same words in many unsent emails: `{ids, find, next}`. With
 * `check: true` this only counts. `{undo}` takes the changes that a call
 * returned and puts the old words back. Scheduled emails keep their time.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  await ensureContactTables();

  if (Array.isArray(body?.undo)) {
    const back: DraftChange[] = body.undo.map(
      (c: Partial<DraftChange> | null) => ({
        id: str(c?.id),
        was: { subject: str(c?.now?.subject), text: str(c?.now?.text) },
        now: { subject: str(c?.was?.subject), text: str(c?.was?.text) },
      }),
    );
    // Going back to nothing would leave an empty email that can be sent.
    const kept = back.filter((c) => c.id && c.now.text && c.now.subject);
    return NextResponse.json({ changed: await rewriteDrafts(kept) });
  }

  const find = oneLineEnd(str(body?.find));
  const next = oneLineEnd(str(body?.next));
  const ids = (Array.isArray(body?.ids) ? body.ids : []).map(String);
  if (!find) {
    return NextResponse.json(
      { error: "Paste the text that has to change." },
      { status: 422 },
    );
  }
  if (find === next) {
    return NextResponse.json(
      { error: "The old and the new text are the same." },
      { status: 422 },
    );
  }

  const contacts = await prisma.contact.findMany({
    where: { id: { in: ids }, draftAt: { not: null } },
    select: {
      id: true,
      website: true,
      email: true,
      draftSubject: true,
      draftText: true,
      scheduledAt: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const changes: DraftChange[] = [];
  let example: { label: string; subject: string; text: string } | null = null;
  let scheduled = 0;
  let emptied = 0;
  for (const c of contacts) {
    const was = { subject: c.draftSubject, text: c.draftText };
    const now = changeText(was, find, next);
    if (!now) continue;
    // Not one that would lose its whole message or subject.
    if ((was.text && !now.text) || (was.subject && !now.subject)) {
      emptied++;
      continue;
    }
    changes.push({ id: c.id, was, now });
    if (c.scheduledAt) scheduled++;
    example ??= { label: c.website || c.email || "", ...now };
  }

  const counts = {
    total: contacts.length,
    changing: changes.length,
    scheduled,
    emptied,
    example,
  };
  if (body.check === true) return NextResponse.json(counts);
  return NextResponse.json({
    ...counts,
    changed: await rewriteDrafts(changes),
    changes,
  });
}
