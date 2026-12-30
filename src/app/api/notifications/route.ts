import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { REPLIED_FIRST } from "@/lib/contactTypes";
import { ensureContactTables } from "@/lib/contacts";

/** Emails from contacts that nobody has opened yet, newest first. */
async function newReplies() {
  await ensureContactTables();
  const rows = await prisma.contact.findMany({
    where: { newReplyAt: { not: null } },
    orderBy: { newReplyAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      website: true,
      email: true,
      newReplyAt: true,
    },
  });
  return rows.map((r) => ({
    id: `reply-${r.id}-${r.newReplyAt?.getTime()}`,
    type: "reply",
    text: `New reply from ${r.name || r.website || r.email}`,
    url: `/admin/contacts?open=${r.id}`,
    createdAt: r.newReplyAt,
  }));
}

/** Scheduled emails that did not go out and still need a look. */
async function notSent() {
  await ensureContactTables();
  const rows = await prisma.contact.findMany({
    where: {
      draftAt: { not: null },
      scheduledAt: null,
      scheduleNote: { notIn: ["", REPLIED_FIRST] },
    },
    take: 20,
    select: { id: true, name: true, website: true, email: true, draftAt: true },
  });
  return rows.map((r) => ({
    id: `failed-${r.id}-${r.draftAt?.getTime()}`,
    type: "failed",
    text: `Scheduled email to ${r.name || r.website || r.email} was not sent`,
    url: `/admin/contacts?open=${r.id}`,
    createdAt: r.draftAt,
  }));
}

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const latestUsers = await prisma.user.findMany({
      where: {},
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, firstName: true, lastName: true, createdAt: true },
    });

    const latestInvoices = await prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, num: true, status: true, createdAt: true },
    });

    // The rest of the list is still worth showing if this step fails.
    const replies = await Promise.all([notSent(), newReplies()])
      .then((x) => x.flat())
      .catch((e) => {
        console.error("New replies could not be loaded:", e);
        return [];
      });

    const notifications = [
      ...latestUsers.map((u) => ({
        id: `user-${u.id}`,
        type: "user",
        text: `New user: ${u.firstName ?? ""} ${u.lastName ?? ""}`.trim(),
        url: `/admin/users`,
        createdAt: u.createdAt,
      })),
      ...latestInvoices.map((i) => ({
        id: `inv-${i.id}`,
        type: "invoice",
        text: `Invoice ${i.num} — ${i.status}`,
        url: `/admin/invoices`,
        createdAt: i.createdAt,
      })),
    ].slice(0, 8);

    return new Response(JSON.stringify({ notifications, replies }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "Failed to load notifications" }),
      { status: 500 },
    );
  }
}
