import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { sourceName } from "@/lib/videoSource";
import { saveView } from "@/lib/videoViews";

const viewSchema = z.object({
  id: z.uuid(),
  percent: z.union([
    z.literal(0),
    z.literal(25),
    z.literal(50),
    z.literal(75),
    z.literal(100),
  ]),
  mobile: z.boolean(),
  contact: z.boolean(),
  from: z.string().max(200),
});

// Visitors are not logged in. It only counts, and answers with nothing.
export async function POST(req: NextRequest) {
  const origin = req.headers.get("sec-fetch-site");
  if (origin && origin !== "same-origin")
    return new NextResponse(null, { status: 403 });

  const parsed = viewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  // Our own plays would spoil the numbers.
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    const { from: site, ...view } = parsed.data;
    // Vercel works out the country. The address itself is not kept.
    const country = req.headers.get("x-vercel-ip-country") ?? "";
    await saveView({
      ...view,
      country: /^[A-Z]{2}$/.test(country) ? country : "",
      source: sourceName(site),
    });
  }
  return new NextResponse(null, { status: 204 });
}
