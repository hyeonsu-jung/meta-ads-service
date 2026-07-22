import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { MetaApiError, fetchAdAccounts } from "@/lib/meta";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  try {
    const accounts = await fetchAdAccounts(session.accessToken);
    return NextResponse.json({
      accounts,
      user: { id: session.userId, name: session.userName },
    });
  } catch (e) {
    if (e instanceof MetaApiError && e.isAuthError) {
      return NextResponse.json(
        { error: "세션이 만료되었습니다. 다시 로그인해 주세요." },
        { status: 401 },
      );
    }
    console.error(e);
    return NextResponse.json(
      { error: "Meta API 조회에 실패했습니다." },
      { status: 502 },
    );
  }
}
