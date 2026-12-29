import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  getGoogleStatus,
  removeGoogle,
  saveGoogleKeys,
} from "@/lib/googleMeet";

const schema = z.object({
  clientId: z
    .string()
    .trim()
    .max(300)
    .regex(/^[\w-]+\.apps\.googleusercontent\.com$/),
  clientSecret: z.string().trim().min(10).max(300).regex(/^\S+$/),
});

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session.user : null;
}

const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });

export async function GET() {
  if (!(await requireAdmin())) return forbidden();
  return NextResponse.json(await getGoogleStatus());
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return forbidden();

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return NextResponse.json(
      {
        error:
          field === "clientSecret"
            ? "Check the client secret. It should have no spaces."
            : "Check the client ID. It ends in .apps.googleusercontent.com",
      },
      { status: 422 },
    );
  }

  await saveGoogleKeys(admin.id as string, parsed.data);
  return NextResponse.json(await getGoogleStatus());
}

export async function DELETE() {
  if (!(await requireAdmin())) return forbidden();
  await removeGoogle();
  return NextResponse.json(await getGoogleStatus());
}
