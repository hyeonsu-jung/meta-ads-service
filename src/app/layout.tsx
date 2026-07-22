import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meta Ads Service",
  description: "Meta 광고계정 관리 서비스",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  return (
    <html lang="ko">
      <body className="antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-4">
            <span className="text-xl font-bold text-slate-900">
              Meta Ads Service
            </span>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              Nasmedia
            </span>
            {session && (
              <nav className="ml-8 flex items-center gap-4 text-sm">
                <a href="/" className="text-slate-600 transition hover:text-slate-900">
                  대시보드
                </a>
                <a
                  href="/assistant"
                  className="text-slate-600 transition hover:text-slate-900"
                >
                  AI 어시스턴트
                </a>
              </nav>
            )}
            {session && (
              <div className="ml-auto flex items-center gap-3">
                <span className="text-sm text-slate-600">
                  {session.userName}
                </span>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
                  >
                    로그아웃
                  </button>
                </form>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
