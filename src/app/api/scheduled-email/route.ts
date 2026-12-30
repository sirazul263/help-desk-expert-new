import { NextResponse } from "next/server";
import { sendDueEmails } from "@/lib/scheduledEmail";

export const maxDuration = 60;

/**
 * Called every few minutes by .github/workflows/send-scheduled-email.yml and by
 * open admin pages. It needs no login: a call can only send what an admin has
 * already scheduled for this moment, and the answer holds nothing private.
 */
export async function POST() {
  const { sent, failed } = await sendDueEmails();
  return NextResponse.json({ sent, failed });
}
