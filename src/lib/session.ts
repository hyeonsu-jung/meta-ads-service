import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "mas_session";
export const OAUTH_STATE_COOKIE = "mas_oauth_state";

export interface Session {
  accessToken: string;
  userId: string;
  userName: string;
  /** epoch ms — 토큰 만료 시각 */
  expiresAt: number;
}

function encryptionKey(): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET 환경변수가 설정되지 않았습니다.");
  }
  return crypto.createHash("sha256").update(secret).digest();
}

/** 세션을 AES-256-GCM으로 암호화해 쿠키 값 문자열로 만든다. */
export function sealSession(session: Session): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function unsealSession(value: string): Session | null {
  try {
    const raw = Buffer.from(value, "base64url");
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv);
    decipher.setAuthTag(tag);
    const json = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
    const session = JSON.parse(json) as Session;
    if (!session.accessToken || session.expiresAt <= Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

/** 현재 요청의 세션을 반환한다. 없거나 만료됐으면 null. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  return value ? unsealSession(value) : null;
}
