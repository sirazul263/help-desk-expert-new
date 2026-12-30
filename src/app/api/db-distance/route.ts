import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const ms: number[] = [];
  for (let i = 0; i < 6; i++) {
    const start = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    ms.push(Math.round(performance.now() - start));
  }
  return Response.json({ region: process.env.VERCEL_REGION, ms });
}
