import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { GOOGLE_STATE_COOKIE, googleConsentUrl } from "@/lib/googleMeet";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const state = randomBytes(24).toString("hex");
  const url = await googleConsentUrl(state).catch(() => null);
  if (!url) {
    return NextResponse.redirect(
      new URL("/admin/google-meet?result=keys", req.url),
    );
  }

  const res = NextResponse.redirect(url);
  res.cookies.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/admin/google",
    maxAge: 600,
  });
  return res;
}
