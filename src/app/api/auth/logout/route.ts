import { NextResponse } from "next/server";
import { appUrl } from "@/lib/oauth";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST() {
  // 303: POST 후 GET으로 리다이렉트
  const res = NextResponse.redirect(new URL("/login", appUrl()), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
