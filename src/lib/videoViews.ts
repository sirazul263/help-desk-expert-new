import { prisma } from "@/lib/prisma";
import { bounds, Range } from "@/lib/ranges";

const TABLE = [
  `CREATE TABLE IF NOT EXISTS "video_views" (
    "id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "percent" INTEGER NOT NULL DEFAULT 0,
    "mobile" BOOLEAN NOT NULL DEFAULT false,
    "contact" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "video_views_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "video_views_at_idx" ON "video_views"("at")`,
];

let ready: Promise<void> | null = null;

export function ensureVideoTable(): Promise<void> {
  ready ??= (async () => {
    const run = async () => {
      for (const sql of TABLE) await prisma.$executeRawUnsafe(sql);
    };
    // Two requests creating it at once can clash; the second try finds it there.
    await run().catch(run);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

const DAY = 24 * 60 * 60 * 1000;
// More than this in a minute is not visitors.
const MOST_PER_MINUTE = 100;

export interface Watched {
  id: string;
  percent: number;
  mobile: boolean;
  contact: boolean;
}

/** Saves a play, or how far the same play has come. It never goes back. */
export async function saveView({ id, percent, mobile, contact }: Watched) {
  await ensureVideoTable();
  const now = Date.now();
  const where = { id, at: { gte: new Date(now - DAY) } };

  if (!(await prisma.videoView.findUnique({ where: { id } }))) {
    const recent = await prisma.videoView.count({
      where: { at: { gte: new Date(now - 60_000) } },
    });
    if (recent >= MOST_PER_MINUTE) return;
    await prisma.videoView.createMany({
      data: [{ id, mobile, at: new Date(now) }],
      skipDuplicates: true,
    });
  }
  if (percent > 0) {
    await prisma.videoView.updateMany({
      where: { ...where, percent: { lt: percent } },
      data: { percent },
    });
  }
  if (contact) {
    await prisma.videoView.updateMany({ where, data: { contact: true } });
  }
}

export interface ViewCounts {
  range: Range;
  plays: number;
  half: number;
  finished: number;
  contact: number;
  mobile: number;
}

/** The plays in each of these periods, which may overlap. */
export async function getViews(ranges: Range[]): Promise<ViewCounts[]> {
  const periods = ranges.map((range) => ({ ...bounds(range), range }));
  const views = await prisma.videoView.findMany({
    where: {
      at: {
        gte: new Date(Math.min(...periods.map((p) => p.start.getTime()))),
        lt: new Date(Math.max(...periods.map((p) => p.end.getTime()))),
      },
    },
    select: { at: true, percent: true, mobile: true, contact: true },
  });
  return periods.map(({ range, start, end }) => {
    const here = views.filter((v) => v.at >= start && v.at < end);
    return {
      range,
      plays: here.length,
      half: here.filter((v) => v.percent >= 50).length,
      finished: here.filter((v) => v.percent >= 100).length,
      contact: here.filter((v) => v.contact).length,
      mobile: here.filter((v) => v.mobile).length,
    };
  });
}
