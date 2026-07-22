"use client";

import { useMemo, useState } from "react";
import type { AdAccount } from "@/lib/meta";

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  DISABLED: "bg-red-50 text-red-700",
  CLOSED: "bg-slate-100 text-slate-500",
  UNSETTLED: "bg-amber-50 text-amber-700",
};

export default function AccountsTable({ accounts }: { accounts: AdAccount[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [business, setBusiness] = useState("ALL");

  const statuses = useMemo(
    () => Array.from(new Set(accounts.map((a) => a.status))).sort(),
    [accounts],
  );
  const businesses = useMemo(
    () =>
      Array.from(new Set(accounts.map((a) => a.business).filter(Boolean))).sort(),
    [accounts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((a) => {
      if (status !== "ALL" && a.status !== status) return false;
      if (business !== "ALL" && a.business !== business) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.id.includes(q))
        return false;
      return true;
    });
  }, [accounts, query, status, business]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="계정명 또는 ID 검색"
          className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="ALL">모든 상태</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={business}
          onChange={(e) => setBusiness(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="ALL">모든 비즈니스</option>
          {businesses.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <span className="ml-auto text-sm text-slate-500">
          {filtered.length}개 계정
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">계정명</th>
              <th className="px-4 py-3">계정 ID</th>
              <th className="px-4 py-3">비즈니스</th>
              <th className="px-4 py-3">상태</th>
              <th className="px-4 py-3">통화</th>
              <th className="px-4 py-3">누적 지출</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="max-w-md truncate px-4 py-3 font-medium text-slate-900">
                  {a.name || "(이름 없음)"}
                </td>
                <td className="px-4 py-3 font-mono text-slate-600">{a.id}</td>
                <td className="px-4 py-3 text-slate-600">{a.business || "-"}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      STATUS_STYLE[a.status] ?? "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {a.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{a.currency}</td>
                <td className="px-4 py-3 text-slate-600">
                  {formatSpent(a.amountSpent, a.currency)}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  조건에 맞는 계정이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** amount_spent는 통화 최소 단위(센트 등) 문자열로 내려온다. */
function formatSpent(amount: string | null, currency: string): string {
  if (!amount) return "-";
  const n = Number(amount);
  if (Number.isNaN(n)) return "-";
  // KRW/JPY 등 소수점 없는 통화는 100으로 나누지 않는다.
  const zeroDecimal = ["KRW", "JPY", "VND", "TWD"].includes(currency);
  const value = zeroDecimal ? n : n / 100;
  return value.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
}
