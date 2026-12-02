import type { NextRequest } from "next/server";

export const GRAPH_BASE = "https://graph.facebook.com";

/** 광고계정 조회 + Ads MCP 서버 연동(리포팅·광고 관리)에 필요한 권한 */
export const OAUTH_SCOPES =
  "ads_mcp_management,ads_read,ads_management,business_management";

export function apiVersion(): string {
  return process.env.META_API_VERSION ?? "v23.0";
}

/**
 * 서비스 기본 URL을 결정한다.
 * 1) APP_URL 환경변수가 있으면 그것을 사용
 * 2) 없으면 요청의 x-forwarded-proto / x-forwarded-host 헤더에서 유추 (Vercel 등 프록시 환경)
 * 3) 둘 다 없으면 http://localhost:3000
 */
export function resolveBaseUrl(req?: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (req) {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    const host =
      req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (host) return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

/** OAuth redirect_uri — 로그인 시작과 콜백에서 동일한 값을 써야 한다. */
export function redirectUri(req?: NextRequest): string {
  return `${resolveBaseUrl(req)}/api/auth/callback`;
}

export function isOAuthConfigured(): boolean {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
}
