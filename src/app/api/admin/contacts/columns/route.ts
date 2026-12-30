import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ensureContactTables, getColumns } from "@/lib/contacts";
import {
  FIELD_LABELS,
  HIDEABLE,
  Hideable,
  MAX_COLUMNS,
} from "@/lib/contactTypes";

async function isAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

const forbidden = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });
const bad = (error: string) => NextResponse.json({ error }, { status: 422 });

const readName = (v: unknown) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "";

/** Why a column can't have this name, or null if it can. */
async function nameProblem(name: string, exceptId?: string) {
  if (!name) return "Enter a column name.";
  const { columns } = await getColumns();
  const taken = [
    ...Object.values(FIELD_LABELS),
    ...Object.values(HIDEABLE),
    "Status",
    ...columns.filter((c) => c.id !== exceptId).map((c) => c.name),
  ];
  return taken.some((t) => t.toLowerCase() === name.toLowerCase())
    ? "There is already a column with that name."
    : null;
}

/** Adds a column. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return forbidden();
  const name = readName((await req.json().catch(() => null))?.name);
  await ensureContactTables();
  const problem = await nameProblem(name);
  if (problem) return bad(problem);
  if ((await getColumns()).columns.length >= MAX_COLUMNS) {
    return bad(`You can add up to ${MAX_COLUMNS} columns.`);
  }
  const { id } = await prisma.contactColumn.create({ data: { name } });
  return NextResponse.json({ id, ...(await getColumns()) }, { status: 201 });
}

/** Renames an added column, or shows or hides a built-in one. */
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return forbidden();
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";

  if (Object.hasOwn(HIDEABLE, id)) {
    const hidden = body.hidden === true;
    await prisma.contactColumn.upsert({
      where: { id },
      create: { id, name: HIDEABLE[id as Hideable], hidden },
      update: { hidden },
    });
  } else {
    const name = readName(body?.name);
    const problem = await nameProblem(name, id);
    if (problem) return bad(problem);
    await prisma.contactColumn.updateMany({ where: { id }, data: { name } });
  }
  return NextResponse.json(await getColumns());
}

/** Deletes an added column and everything typed in it. */
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return forbidden();
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!id || Object.hasOwn(HIDEABLE, id)) return bad("Choose a column.");
  await prisma.$transaction([
    prisma.contactColumn.deleteMany({ where: { id } }),
    prisma.$executeRaw`UPDATE "contacts" SET "extra" = "extra" - ${id}::text WHERE jsonb_exists("extra", ${id}::text)`,
  ]);
  return NextResponse.json(await getColumns());
}
