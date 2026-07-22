import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { OAUTH_SCOPES, isOAuthConfigured } from "@/lib/oauth";

const ERROR_MESSAGES: Record<string, string> = {
  denied: "로그인이 취소되었습니다. 다시 시도해 주세요.",
  state: "인증 요청이 만료되었거나 유효하지 않습니다. 다시 시도해 주세요.",
  token: "Meta 인증 처리 중 오류가 발생했습니다. 다시 시도해 주세요.",
  exchange:
    "인증 코드를 토큰으로 교환하지 못했습니다. 앱 시크릿(META_APP_SECRET)과 Meta 앱의 리디렉션 URI 설정을 확인해 주세요.",
  me: "Meta 사용자 정보 조회에 실패했습니다. 다시 시도해 주세요.",
  session:
    "서버에 SESSION_SECRET이 설정되지 않았습니다. 환경변수 등록 후 재배포해 주세요.",
  config:
    "서버에 META_APP_ID / META_APP_SECRET이 설정되지 않았습니다. 환경변수를 확인해 주세요.",
  expired: "세션이 만료되었습니다. 다시 로그인해 주세요.",
  api: "Meta API 조회에 실패했습니다. 다시 로그인해 주세요.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session) redirect("/");

  const { error } = await searchParams;
  const errorMessage = error ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.token) : null;
  const configured = isOAuthConfigured();

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">로그인</h1>
        <p className="mt-2 text-sm text-slate-500">
          Meta 계정으로 로그인하면 접근 권한이 있는 광고계정을 실시간으로
          조회합니다.
        </p>

        {errorMessage && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {!configured && !errorMessage && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            META_APP_ID / META_APP_SECRET이 아직 설정되지 않았습니다.
            <code className="mx-1 rounded bg-amber-100 px-1">.env.local</code>을
            설정한 뒤 서버를 재시작해 주세요.
          </div>
        )}

        <a
          href="/api/auth/login"
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1877F2] px-4 py-3 font-semibold text-white transition hover:bg-[#166FE5]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
            <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.026 1.792-4.697 4.533-4.697 1.313 0 2.686.235 2.686.235v2.971h-1.513c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
          </svg>
          Meta로 로그인
        </a>

        <p className="mt-4 text-xs text-slate-400">
          요청 권한: {OAUTH_SCOPES.split(",").join(", ")}
        </p>
      </div>
    </div>
  );
}
