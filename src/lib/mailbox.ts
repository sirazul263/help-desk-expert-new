import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { readBounce } from "@/lib/bounce";
import { seal, unseal } from "@/lib/secretBox";
import { buildDesignedEmail } from "@/lib/emailDesign";
import { draftData, NO_DRAFT, nextStatus } from "@/lib/contacts";
import { type ContactStatus, REPLIED_FIRST } from "@/lib/contactTypes";

// Private Email's published settings. The admin can't change them, so the
// password can never be sent to another server.
const IMAP = { host: "mail.privateemail.com", port: 993, secure: true };
const SMTP = { host: "mail.privateemail.com", port: 465, secure: true };

const LABEL = "private-email";
const DAY = 24 * 60 * 60 * 1000;
const FIRST_SYNC_DAYS = 60;
// Older mail that turns up with a newly added contact is not news.
const NEW_REPLY_DAYS = 7;
const MAX_LISTED = 1000;
const MAX_READ = 40;
const MAX_BOUNCES = 30;

// One row in the existing accounts table: access_token holds the encrypted
// login, session_state the address, and expires_at when we last checked.
const ROW = {
  provider_providerAccountId: {
    provider: LABEL,
    providerAccountId: "site",
  },
};

/** An error whose message is safe and useful to show in the admin panel. */
export class MailboxError extends Error {}

export interface MailboxLogin {
  email: string;
  password: string;
  senderName: string;
}

/** Never includes the password. */
export async function getMailboxStatus() {
  const row = await prisma.account.findUnique({
    where: ROW,
    select: { access_token: true, session_state: true, expires_at: true },
  });
  return {
    connected: !!row?.access_token,
    email: row?.access_token ? row.session_state : null,
    checkedAt: row?.expires_at
      ? new Date(row.expires_at * 1000).toISOString()
      : null,
  };
}

async function loadLogin(): Promise<MailboxLogin> {
  const row = await prisma.account.findUnique({ where: ROW });
  if (!row?.access_token) {
    throw new MailboxError("Connect Private Email first.");
  }
  try {
    return JSON.parse(unseal(row.access_token, LABEL));
  } catch {
    throw new MailboxError(
      "The saved password can't be read. Connect Private Email again.",
    );
  }
}

function imapClient({ email, password }: MailboxLogin) {
  const client = new ImapFlow({
    ...IMAP,
    auth: { user: email, pass: password },
    logger: false,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  // Without a listener, a dropped connection would stop the whole server.
  client.on("error", () => {});
  return client;
}

function smtpTransport({ email, password }: MailboxLogin) {
  return nodemailer.createTransport({
    ...SMTP,
    auth: { user: email, pass: password },
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
}

/** Turns a mail library error into one we can show. */
function explain(e: unknown): MailboxError {
  if (e instanceof MailboxError) return e;
  const err = e as {
    authenticationFailed?: boolean;
    code?: string;
    message?: string;
  };
  if (err.authenticationFailed || err.code === "EAUTH") {
    return new MailboxError(
      "Private Email did not accept the email address or password.",
    );
  }
  console.error("Private Email error:", err.code, err.message);
  return new MailboxError("Could not reach Private Email. Please try again.");
}

/** Checks that the login can both read and send, then saves it encrypted. */
export async function connectMailbox(userId: string, login: MailboxLogin) {
  const client = imapClient(login);
  try {
    await client.connect();
    await client.logout();
    await smtpTransport(login).verify();
  } catch (e) {
    client.close();
    throw explain(e);
  }
  const data = {
    userId,
    access_token: seal(JSON.stringify(login), LABEL),
    session_state: login.email,
    expires_at: null,
  };
  await prisma.account.upsert({
    where: ROW,
    create: { ...ROW.provider_providerAccountId, type: "mailbox", ...data },
    update: data,
  });
}

export async function removeMailbox() {
  await prisma.account.deleteMany({ where: ROW.provider_providerAccountId });
}

async function sentFolder(client: ImapFlow): Promise<string | null> {
  const boxes = await client.list();
  return (
    (
      boxes.find((b) => b.specialUse === "\\Sent") ??
      boxes.find((b) => /^sent/i.test(b.name)) ??
      null
    )?.path ?? null
  );
}

const refFor = (messageId: string, contactId: string) =>
  `msg:${messageId}:${contactId}`;

/** Sends one email to one contact and adds it to their history. */
export async function sendToContact(
  contact: {
    id: string;
    email: string;
    status: string;
  },
  subject: string,
  body: string,
  design = false,
): Promise<void> {
  const login = await loadLogin();
  const last = await prisma.contactEvent.findFirst({
    where: {
      contactId: contact.id,
      // A follow-up belongs under the email that got no answer.
      kind: /^re:/i.test(subject)
        ? { in: ["email_in", "email_out"] }
        : "email_in",
      ref: { startsWith: "msg:" },
    },
    orderBy: { at: "desc" },
    select: { ref: true },
  });
  const replyTo = last?.ref?.match(/^msg:(<.+>):[^:]+$/)?.[1];
  const messageId = `<${randomUUID()}@${login.email.split("@")[1]}>`;
  const at = new Date();
  const mail = {
    from: { name: login.senderName, address: login.email },
    to: contact.email,
    subject,
    text: body,
    ...(design ? { html: buildDesignedEmail(subject, body) } : {}),
    messageId,
    date: at,
    ...(replyTo ? { inReplyTo: replyTo, references: replyTo } : {}),
  };

  let raw: Buffer;
  try {
    raw = await new MailComposer(mail).compile().build();
    await smtpTransport(login).sendMail({
      envelope: { from: login.email, to: [contact.email] },
      raw,
    });
  } catch (e) {
    throw explain(e);
  }

  // The email has gone. Nothing after this may look like a sending problem,
  // or it could be sent twice.
  try {
    await prisma.$transaction([
      prisma.contactEvent.create({
        data: {
          contactId: contact.id,
          kind: "email_out",
          subject,
          text: body,
          auto: true,
          ref: refFor(messageId, contact.id),
          at,
        },
      }),
      prisma.contact.update({
        where: { id: contact.id },
        data: {
          status: nextStatus(contact.status as ContactStatus, "emailed"),
          lastContactAt: at,
          newReplyAt: null,
          // Sent again. If it comes back again, it is marked again.
          undeliveredAt: null,
          undeliveredNote: "",
          ...draftData(NO_DRAFT),
        },
      }),
    ]);
  } catch (e) {
    console.error("Sent email was not logged:", e);
  }

  const client = imapClient(login);
  try {
    await client.connect();
    const sent = await sentFolder(client);
    if (sent) await client.append(sent, raw, ["\\Seen"], at);
    await client.logout();
  } catch (e) {
    client.close();
    console.error("Copy to Sent failed:", (e as Error).message);
  }
}

/** Marks a contact whose email came back. False if that was already known. */
async function saveBounce(
  contactId: string,
  report: { at: Date; ref: string },
  reason: string,
): Promise<boolean> {
  const ref = `${report.ref}:${contactId}`;
  if (await prisma.contactEvent.findFirst({ where: { ref } })) return false;
  // Only believe a report about an email that was really sent.
  const sent = await prisma.contactEvent.findFirst({
    where: { contactId, kind: "email_out", at: { lte: report.at } },
    orderBy: { at: "desc" },
    select: { subject: true },
  });
  if (!sent) return false;
  try {
    await prisma.$transaction([
      prisma.contactEvent.create({
        data: {
          contactId,
          kind: "bounce",
          subject: sent.subject,
          text: reason,
          auto: true,
          ref,
          at: report.at,
        },
      }),
      prisma.contact.update({
        where: { id: contactId },
        data: {
          undeliveredAt: report.at,
          undeliveredNote: reason,
          scheduledAt: null,
        },
      }),
    ]);
    return true;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return false;
    throw e;
  }
}

/** Drops the older emails that mail apps repeat under a reply. */
export function withoutQuote(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const cut = lines.findIndex(
    (l, i) =>
      /^-{2,}\s*Original Message/i.test(l) ||
      (/^On .+/.test(l) &&
        /wrote:\s*$/.test(
          [l, lines[i + 1] ?? "", lines[i + 2] ?? ""]
            .join(" ")
            .replace(/wrote:.*$/, "wrote:"),
        )) ||
      (/^>/.test(l) && lines.slice(i).every((x) => !x.trim() || /^>/.test(x))),
  );
  const own = (cut < 0 ? lines : lines.slice(0, cut)).join("\n").trim();
  return (own || text.trim()).slice(0, 10_000);
}

interface Found {
  box: string;
  uid: number;
  contactId: string;
  incoming: boolean;
  subject: string;
  at: Date;
  ref: string;
}

/**
 * Reads new mail to and from people on the contact list. Other mail is only
 * looked at by address, and is never opened, saved or changed.
 */
export async function syncMailbox(): Promise<{ added: number; more: boolean }> {
  const login = await loadLogin();
  const row = await prisma.account.findUnique({
    where: ROW,
    select: { expires_at: true },
  });
  const contacts = await prisma.contact.findMany({
    where: { email: { not: null } },
    select: {
      id: true,
      email: true,
      status: true,
      lastContactAt: true,
      newReplyAt: true,
      scheduledAt: true,
      createdAt: true,
    },
  });
  const byEmail = new Map(contacts.map((c) => [c.email as string, c]));
  byEmail.delete(login.email.toLowerCase());

  const startedAt = Date.now();
  const lastCheck = (row?.expires_at ?? 0) * 1000;
  // Someone added since the last check may have older mail to pick up.
  const fresh = contacts.some((c) => c.createdAt.getTime() > lastCheck);
  const since = new Date(
    fresh ? startedAt - FIRST_SYNC_DAYS * DAY : lastCheck - 2 * DAY,
  );

  const client = imapClient(login);
  let added = 0;
  let more = false;
  try {
    await client.connect();
    const sent = await sentFolder(client);
    const found: Found[] = [];
    const reports: { uid: number; at: Date; ref: string }[] = [];
    for (const box of ["INBOX", ...(sent ? [sent] : [])]) {
      const incoming = box === "INBOX";
      const lock = await client.getMailboxLock(box, { readOnly: true });
      try {
        const uids = (await client.search({ since }, { uid: true })) || [];
        const recent = uids.slice(-MAX_LISTED);
        if (!recent.length) continue;
        for await (const m of client.fetch(
          recent,
          { uid: true, envelope: true, internalDate: true },
          { uid: true },
        )) {
          const env = m.envelope;
          if (!env) continue;
          const people = incoming
            ? (env.from ?? [])
            : [...(env.to ?? []), ...(env.cc ?? [])];
          // Mail servers report an email that could not be delivered.
          const arrived = new Date(m.internalDate ?? env.date ?? startedAt);
          if (
            incoming &&
            /^(mailer-daemon|postmaster)@/i.test(
              env.from?.[0]?.address ?? "",
            ) &&
            (fresh || arrived.getTime() > lastCheck - DAY / 24)
          ) {
            reports.push({
              uid: m.uid,
              at: arrived,
              ref: `bounce:${env.messageId || m.uid}`,
            });
          }
          const ids = new Set(
            people.flatMap((p) => {
              const c = byEmail.get((p.address ?? "").toLowerCase());
              return c ? [c.id] : [];
            }),
          );
          for (const contactId of ids) {
            const at = env.date ? new Date(env.date) : new Date();
            found.push({
              box,
              uid: m.uid,
              contactId,
              incoming,
              subject: (env.subject ?? "").slice(0, 300),
              at:
                isNaN(at.getTime()) || at.getTime() > startedAt
                  ? new Date(startedAt)
                  : at,
              ref: refFor(env.messageId || `${box}/${m.uid}`, contactId),
            });
          }
        }
      } finally {
        lock.release();
      }
    }

    const known = new Set(
      (
        await prisma.contactEvent.findMany({
          where: { ref: { in: found.map((f) => f.ref) } },
          select: { ref: true },
        })
      ).map((e) => e.ref),
    );
    const news = found
      .filter((f) => !known.has(f.ref) && known.add(f.ref))
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    more = news.length > MAX_READ;

    for (const n of news.slice(0, MAX_READ)) {
      const lock = await client.getMailboxLock(n.box, { readOnly: true });
      let text = "";
      let automatic = false;
      try {
        const m = await client.fetchOne(
          String(n.uid),
          { source: { maxLength: 1_000_000 } },
          { uid: true },
        );
        if (m && m.source) {
          const mail = await simpleParser(m.source, { skipImageLinks: true });
          text = withoutQuote(mail.text ?? "");
          const auto = String(mail.headers.get("auto-submitted") ?? "no");
          automatic = !/^no\b/i.test(auto);
        }
      } finally {
        lock.release();
      }

      const c = contacts.find((x) => x.id === n.contactId);
      if (!c) continue;
      // An out-of-office message is kept, but is not a reply from the person.
      const status =
        automatic && n.incoming
          ? (c.status as ContactStatus)
          : nextStatus(
              c.status as ContactStatus,
              n.incoming ? "replied" : "emailed",
            );
      const lastContactAt =
        c.lastContactAt && c.lastContactAt > n.at ? c.lastContactAt : n.at;
      let newReplyAt = c.newReplyAt;
      let stop = false;
      if (!n.incoming) {
        if (newReplyAt && newReplyAt <= n.at) newReplyAt = null;
      } else if (
        !automatic &&
        n.at.getTime() > startedAt - NEW_REPLY_DAYS * DAY
      ) {
        const answer = await prisma.contactEvent.findFirst({
          where: { contactId: c.id, kind: "email_out" },
          orderBy: { at: "desc" },
          select: { at: true },
        });
        if (!answer || answer.at < n.at) {
          newReplyAt = n.at;
          stop = Boolean(c.scheduledAt);
        }
      }
      const saving = prisma.$transaction([
        prisma.contactEvent.create({
          data: {
            contactId: c.id,
            kind: !n.incoming
              ? "email_out"
              : automatic
                ? "email_auto"
                : "email_in",
            subject: n.subject,
            text,
            auto: true,
            ref: n.ref,
            at: n.at,
          },
        }),
        prisma.contact.update({
          where: { id: c.id },
          data: {
            status,
            lastContactAt,
            newReplyAt,
            // An answer proves that the address works.
            ...(n.incoming ? { undeliveredAt: null, undeliveredNote: "" } : {}),
            ...(stop ? { scheduledAt: null, scheduleNote: REPLIED_FIRST } : {}),
          },
        }),
      ]);
      try {
        await saving;
      } catch (e) {
        // Another check, running at the same time, has just saved this email.
        if ((e as { code?: string }).code === "P2002") continue;
        throw e;
      }
      c.newReplyAt = newReplyAt;
      if (stop) c.scheduledAt = null;
      c.status = status;
      c.lastContactAt = lastContactAt;
      added++;
    }
    for (const r of reports.slice(-MAX_BOUNCES)) {
      const lock = await client.getMailboxLock("INBOX", { readOnly: true });
      let source = "";
      try {
        const m = await client.fetchOne(
          String(r.uid),
          { source: { maxLength: 200_000 } },
          { uid: true },
        );
        if (m && m.source) source = m.source.toString("utf8");
      } finally {
        lock.release();
      }
      for (const { emails, reason } of readBounce(source)) {
        const c = emails.map((e) => byEmail.get(e)).find(Boolean);
        if (c && (await saveBounce(c.id, r, reason))) added++;
      }
    }
    await client.logout();
  } catch (e) {
    client.close();
    throw explain(e);
  }

  // With more still to read, the next check starts from the same place.
  if (!more) {
    await prisma.account.updateMany({
      where: ROW.provider_providerAccountId,
      data: { expires_at: Math.floor(startedAt / 1000) },
    });
  }
  return { added, more };
}
