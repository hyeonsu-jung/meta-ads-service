import { NextRequest, NextResponse } from "next/server";
import {
  GRAPH_BASE,
  apiVersion,
  redirectUri,
  resolveBaseUrl,
} from "@/lib/oauth";
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  sealSession,
  type Session,
} from "@/lib/session";

function loginRedirect(baseUrl: string, error: string): NextResponse {
  const res = NextResponse.redirect(new URL(`/login?error=${error}`, baseUrl));
  res.cookies.delete(OAUTH_STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const baseUrl = resolveBaseUrl(req);
  const params = req.nextUrl.searchParams;

  // 사용자가 동의 화면에서 취소한 경우
  if (params.get("error")) {
    return loginRedirect(baseUrl, "denied");
  }

  const code = params.get("code");
  const state = params.get("state");
  const savedState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!code || !state || !savedState || state !== savedState) {
    return loginRedirect(baseUrl, "state");
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  if (!appId || !appSecret) {
    return loginRedirect(baseUrl, "config");
  }
  if (!process.env.SESSION_SECRET) {
    return loginRedirect(baseUrl, "session");
  }

  try {
    // 1) code → 단기 access token (redirect_uri는 로그인 시작 때와 동일해야 함)
    const tokenRes = await fetch(
      `${GRAPH_BASE}/${apiVersion()}/oauth/access_token?` +
        new URLSearchParams({
          client_id: appId,
          client_secret: appSecret,
          redirect_uri: redirectUri(req),
          code,
        }).toString(),
    );
    if (!tokenRes.ok) {
      console.error("토큰 교환 실패:", await tokenRes.text());
      return loginRedirect(baseUrl, "exchange");
    }
    const shortLived = (await tokenRes.json()) as { access_token: string };

    // 2) 단기 토큰 → 장기 토큰 (약 60일)
    let accessToken = shortLived.access_token;
    let expiresInSec = 60 * 60; // 장기 교환 실패 시 보수적으로 1시간
    const longRes = await fetch(
      `${GRAPH_BASE}/${apiVersion()}/oauth/access_token?` +
        new URLSearchParams({
          grant_type: "fb_exchange_token",
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: accessToken,
        }).toString(),
    );
    if (longRes.ok) {
      const longLived = (await longRes.json()) as {
        access_token: string;
        expires_in?: number;
      };
      accessToken = longLived.access_token;
      expiresInSec = longLived.expires_in ?? 60 * 24 * 60 * 60;
    }

    // 3) 로그인한 사용자 정보
    const meRes = await fetch(
      `${GRAPH_BASE}/${apiVersion()}/me?fields=id,name&access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!meRes.ok) {
      console.error("사용자 정보 조회 실패:", await meRes.text());
      return loginRedirect(baseUrl, "me");
    }
    const me = (await meRes.json()) as { id: string; name: string };

    const session: Session = {
      accessToken,
      userId: me.id,
      userName: me.name,
      expiresAt: Date.now() + expiresInSec * 1000,
    };

    const res = NextResponse.redirect(new URL("/", baseUrl));
    res.cookies.set(SESSION_COOKIE, sealSession(session), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: expiresInSec,
      path: "/",
    });
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  } catch (e) {
    console.error("OAuth 콜백 처리 실패:", e);
    return loginRedirect(baseUrl, "token");
  }
}
