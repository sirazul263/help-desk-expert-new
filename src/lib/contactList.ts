import { prisma } from "@/lib/prisma";
import {
  CONTACT_SELECT,
  ensureContactTables,
  getColumns,
} from "@/lib/contacts";
import { getMailboxStatus } from "@/lib/mailbox";
import { getFollowUp, getTemplates } from "@/lib/templateStore";

/** Everything the contact list shows. Asked for at once, to keep it quick. */
export async function loadContactList() {
  const load = async () => {
    const [contacts, columns, templates, followUp, mailbox, automatic] =
      await Promise.all([
        prisma.contact.findMany({
          select: CONTACT_SELECT,
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        }),
        getColumns(),
        getTemplates(),
        getFollowUp(),
        getMailboxStatus(),
        prisma.contactEvent.findMany({
          where: { kind: "email_auto" },
          select: { contactId: true, at: true },
          orderBy: { at: "asc" },
        }),
      ]);
    // The latest one of each contact stays.
    const autoReplies = new Map(automatic.map((e) => [e.contactId, e.at]));
    return {
      contacts: contacts.map((c) => ({
        ...c,
        autoReplyAt: autoReplies.get(c.id) ?? null,
      })),
      ...columns,
      templates,
      followUp,
      mailbox,
    };
  };
  try {
    return await load();
  } catch {
    // Right after an update a table or column may still have to be added.
    await ensureContactTables();
    return load();
  }
}
