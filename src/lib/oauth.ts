export const GRAPH_BASE = "https://graph.facebook.com";

/** 광고계정 조회에 필요한 권한 */
export const OAUTH_SCOPES = "ads_read,business_management";

export function apiVersion(): string {
  return process.env.META_API_VERSION ?? "v23.0";
}

export function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export function redirectUri(): string {
  return `${appUrl()}/api/auth/callback`;
}

export function isOAuthConfigured(): boolean {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
}
