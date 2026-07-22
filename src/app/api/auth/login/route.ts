import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  OAUTH_SCOPES,
  apiVersion,
  appUrl,
  isOAuthConfigured,
  redirectUri,
} from "@/lib/oauth";
import { OAUTH_STATE_COOKIE } from "@/lib/session";

export async function GET() {
  if (!isOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=config", appUrl()));
  }

  const state = crypto.randomBytes(16).toString("hex");
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    redirect_uri: redirectUri(),
    state,
    scope: OAUTH_SCOPES,
    response_type: "code",
  });

  const res = NextResponse.redirect(
    `https://www.facebook.com/${apiVersion()}/dialog/oauth?${params.toString()}`,
  );
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  return res;
}
