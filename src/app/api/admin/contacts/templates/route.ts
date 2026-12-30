import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { cleanDraft } from "@/lib/contactTypes";
import {
  draftFromTemplate,
  getFollowUp,
  getTemplates,
  saveFollowUp,
} from "@/lib/templateStore";

const MAX_TEMPLATES = 50;

async function isAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

const problem = (error: string, status = 422) =>
  NextResponse.json({ error }, { status });

const all = async () => {
  const [templates, followUp] = await Promise.all([
    getTemplates(),
    getFollowUp(),
  ]);
  return NextResponse.json({ templates, followUp });
};

/** `{id?, name, subject, text}` saves a template. */
export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return problem("Forbidden", 403);
  const body = await req.json().catch(() => null);
  const data = {
    name: String(body?.name ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60),
    ...cleanDraft(body),
  };
  if (!data.name || !data.subject || !data.text) {
    return problem("Fill in the name, the subject and the message.");
  }
  await ensureContactTables();
  if (body.id) {
    const { count } = await prisma.emailTemplate.updateMany({
      where: { id: String(body.id) },
      data,
    });
    if (!count) return problem("Template not found.", 404);
  } else {
    if ((await prisma.emailTemplate.count()) >= MAX_TEMPLATES) {
      return problem(`You can keep up to ${MAX_TEMPLATES} templates.`);
    }
    await prisma.emailTemplate.create({ data });
  }
  return all();
}

/** `{templateId, days}` sets which follow-up is written, and when. */
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return problem("Forbidden", 403);
  const body = await req.json().catch(() => null);
  const days = Number(body?.days);
  if (!Number.isInteger(days) || days < 1 || days > 60) {
    return problem("Choose 1 to 60 days.");
  }
  await ensureContactTables();
  const templateId = body.templateId ? String(body.templateId) : null;
  if (
    templateId &&
    !(await prisma.emailTemplate.findUnique({ where: { id: templateId } }))
  ) {
    return problem("Template not found.", 404);
  }
  await saveFollowUp({ templateId, days });
  return all();
}

/** `{templateId, ids, check}` writes drafts, or only counts them. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return problem("Forbidden", 403);
  const body = await req.json().catch(() => null);
  const ids = (Array.isArray(body?.ids) ? body.ids : [])
    .slice(0, 5000)
    .map(String);
  if (!ids.length) return problem("Choose contacts first.");
  await ensureContactTables();
  const result = await draftFromTemplate(
    String(body.templateId ?? ""),
    ids,
    body.check === true,
  );
  return result
    ? NextResponse.json(result)
    : problem("Template not found.", 404);
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return problem("Forbidden", 403);
  const id = req.nextUrl.searchParams.get("id") ?? "";
  await ensureContactTables();
  const followUp = await getFollowUp();
  if (followUp.templateId === id) {
    await saveFollowUp({ ...followUp, templateId: null });
  }
  await prisma.emailTemplate.deleteMany({ where: { id } });
  return all();
}
