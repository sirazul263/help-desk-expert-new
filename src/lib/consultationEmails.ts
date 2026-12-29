import { prisma } from "@/lib/prisma";
import { buildAdminEmail, getAppUrl, sendMail } from "@/lib/email";
import { meetingProvider } from "@/lib/meetingLink";

const NOTIFY_TO =
  process.env.CONSULTATION_NOTIFY_EMAIL || "contact@helpdeskxpert.com";

// The form is public, so confirmations are capped to stop it being used to
// send mail to other people's inboxes.
const MAX_CONFIRMATIONS_PER_EMAIL_PER_HOUR = 1;
const MAX_CONFIRMATIONS_PER_HOUR = 20;

export interface ConsultationDetails {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: string;
  website: string;
  agents: string;
  channels: string;
  volume: string;
  tool: string;
  notes: string;
  date: string;
  time: string;
  timezone: string;
  source: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function notifyTeam(c: ConsultationDetails) {
  const appUrl = getAppUrl();
  const rows: [string, string][] = [
    ["Name", `${c.firstName} ${c.lastName}`],
    ["Email", c.email],
    ["Company", c.company],
    ["Role", c.role],
    ["Website", c.website],
    ["Date", c.date],
    ["Time", `${c.time} (${c.timezone})`],
    ["Agents needed", c.agents],
    ["Needs help with", c.channels],
    ["Monthly tickets", c.volume],
    ["Helpdesk tool", c.tool],
    ["Heard about us from", c.source],
    ["Notes", c.notes],
  ];
  const details = rows
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`)
    .join("\n");

  await sendMail({
    to: NOTIFY_TO,
    replyTo: c.email,
    subject: `New consultation request from ${c.company}`
      .replace(/\s+/g, " ")
      .slice(0, 150),
    html: buildAdminEmail(
      "New consultation request",
      `${details}\n\nReply to this email to answer them, or see all requests at ${appUrl}/admin/consultations`,
    ),
  });
}

async function confirmToClient(email: string) {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [fromSameEmail, total] = await Promise.all([
    prisma.consultation.count({
      where: {
        email: { equals: email, mode: "insensitive" },
        createdAt: { gte: since },
      },
    }),
    prisma.consultation.count({ where: { createdAt: { gte: since } } }),
  ]);
  if (
    fromSameEmail > MAX_CONFIRMATIONS_PER_EMAIL_PER_HOUR ||
    total > MAX_CONFIRMATIONS_PER_HOUR
  ) {
    return;
  }

  // Nothing typed into the form is repeated here, for the same reason.
  await sendMail({
    to: email,
    replyTo: NOTIFY_TO,
    subject: "We've got your request",
    html: buildAdminEmail(
      "We've got your request",
      "Hi,\n\nThanks for getting in touch with HelpDeskXpert. We've got your request for a free call, and we'll email you soon to confirm the time.\n\nIf you'd like to add anything, just reply to this email.\n\nBest regards,\nHelpDeskXpert Team",
    ),
  });
}

export async function sendConsultationEmails(c: ConsultationDetails) {
  const results = await Promise.allSettled([
    notifyTeam(c),
    confirmToClient(c.email),
  ]);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Consultation email failed:", result.reason);
    }
  }
}

export const MEETING_EMAIL_SUBJECT = "Your call with HelpDeskXpert";

/** What the Sent Emails page shows. The booking ID ties the link to its booking. */
export function meetingLogBody(id: string, link: string) {
  return `Meeting link: ${link}\nBooking ID: ${id}`;
}

export function readMeetingLog(body: string) {
  const match = body.match(/^Meeting link: (\S+)\nBooking ID: (\S+)$/);
  return match ? { link: match[1], id: match[2] } : null;
}

export async function sendMeetingLinkEmail(
  c: Pick<
    ConsultationDetails,
    "firstName" | "email" | "date" | "time" | "timezone"
  >,
  link: string,
) {
  const day = new Date(`${c.date}T12:00:00Z`);
  const date = Number.isNaN(day.getTime())
    ? c.date
    : day.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
  const href = escapeHtml(link);
  const provider = meetingProvider(link);

  await sendMail({
    to: c.email,
    replyTo: NOTIFY_TO,
    subject: MEETING_EMAIL_SUBJECT,
    html: buildAdminEmail(
      MEETING_EMAIL_SUBJECT,
      [
        `Hi ${escapeHtml(c.firstName)},`,
        "Thanks for booking a call with us. Here are the details:",
        `<strong>Date:</strong> ${escapeHtml(date)}\n<strong>Time:</strong> ${escapeHtml(c.time)}\n<strong>Time zone:</strong> ${escapeHtml(c.timezone)}\n<strong>Where:</strong> ${provider}`,
        `<a href="${href}" style="display:inline-block;padding:12px 26px;border-radius:8px;background:#ff5c35;color:#1c1b24;text-decoration:none;font-weight:700;font-size:15px;">Join the call</a>`,
        `If the button doesn't work, use this link:\n<a href="${href}" style="color:#0b75ff;word-break:break-all;">${href}</a>`,
        "If you need a different time, just reply to this email.",
        "Best regards,\nHelpDeskXpert Team",
      ].join("\n\n"),
    ),
  });
}
