import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { MetaApiError, fetchAdAccounts, type AdAccount } from "@/lib/meta";
import AccountsTable from "@/components/AccountsTable";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");

  let accounts: AdAccount[];
  try {
    accounts = await fetchAdAccounts(session.accessToken);
  } catch (e) {
    if (e instanceof MetaApiError && e.isAuthError) {
      redirect("/login?error=expired");
    }
    console.error(e);
    redirect("/login?error=api");
  }

  const active = accounts.filter((a) => a.status === "ACTIVE").length;
  const businesses = new Set(
    accounts.map((a) => a.business).filter(Boolean),
  ).size;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">광고계정 대시보드</h1>
        <p className="mt-1 text-sm text-slate-500">
          {session.userName} 님이 접근 가능한 광고계정 · Meta Marketing API
          실시간 조회
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="전체 계정" value={accounts.length} />
        <StatCard label="활성(ACTIVE) 계정" value={active} />
        <StatCard label="비즈니스 수" value={businesses} />
      </div>

      <AccountsTable accounts={accounts} />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
