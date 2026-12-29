import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { finishGoogleConnect, GOOGLE_STATE_COOKIE } from "@/lib/googleMeet";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const query = req.nextUrl.searchParams;
  const code = query.get("code");
  const expected = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;

  let result: string;
  if (query.get("error") === "access_denied") {
    result = "cancelled";
  } else if (!code || !expected || query.get("state") !== expected) {
    result = "failed";
  } else {
    result = await finishGoogleConnect(code).catch((e) => {
      console.error("Google connect failed:", (e as Error).message);
      return "failed";
    });
  }

  const res = NextResponse.redirect(
    new URL(`/admin/google-meet?result=${result}`, req.url),
  );
  res.cookies.set(GOOGLE_STATE_COOKIE, "", {
    path: "/api/admin/google",
    maxAge: 0,
  });
  return res;
}
