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
    const [contacts, columns, templates, followUp, mailbox] = await Promise.all(
      [
        prisma.contact.findMany({
          select: CONTACT_SELECT,
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        }),
        getColumns(),
        getTemplates(),
        getFollowUp(),
        getMailboxStatus(),
      ],
    );
    return { contacts, ...columns, templates, followUp, mailbox };
  };
  try {
    return await load();
  } catch {
    // Right after an update a table or column may still have to be added.
    await ensureContactTables();
    return load();
  }
}
