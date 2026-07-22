import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import AssistantChat from "@/components/AssistantChat";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI 어시스턴트</h1>
        <p className="mt-1 text-sm text-slate-500">
          Meta 공식 Ads MCP 서버와 연동된 광고 운영 어시스턴트입니다. 계정 조회,
          성과 리포팅, 캠페인 관리를 대화로 요청하세요.
        </p>
      </div>
      <AssistantChat />
    </div>
  );
}
