import { NextRequest, NextResponse } from "next/server";
import { resolveBaseUrl } from "@/lib/oauth";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST(req: NextRequest) {
  // 303: POST 후 GET으로 리다이렉트
  const res = NextResponse.redirect(
    new URL("/login", resolveBaseUrl(req)),
    303,
  );
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
