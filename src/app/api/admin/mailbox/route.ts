import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  connectMailbox,
  getMailboxStatus,
  MailboxError,
  removeMailbox,
} from "@/lib/mailbox";

export const maxDuration = 60;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  password: z.string().min(1).max(300),
  senderName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n<>"]+$/),
});

const PROBLEMS: Record<string, string> = {
  email: "Enter the full email address.",
  password: "Enter the password.",
  senderName: "Enter the name clients should see.",
};

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session.user : null;
}

const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });

export async function GET() {
  if (!(await requireAdmin())) return forbidden();
  return NextResponse.json(await getMailboxStatus());
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0]);
    return NextResponse.json(
      { error: PROBLEMS[field] ?? "Fill in every box." },
      { status: 422 },
    );
  }

  try {
    await connectMailbox(admin.id as string, parsed.data);
  } catch (e) {
    if (e instanceof MailboxError) {
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
    throw e;
  }
  return NextResponse.json(await getMailboxStatus());
}

export async function DELETE() {
  if (!(await requireAdmin())) return forbidden();
  await removeMailbox();
  return NextResponse.json(await getMailboxStatus());
}
