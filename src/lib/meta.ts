import { GRAPH_BASE, apiVersion } from "@/lib/oauth";

export interface AdAccount {
  id: string;
  name: string;
  business: string;
  status: string;
  currency: string;
  spendCap: string | null;
  amountSpent: string | null;
}

/** Graph API account_status 코드 → 라벨 */
const STATUS_MAP: Record<number, string> = {
  1: "ACTIVE",
  2: "DISABLED",
  3: "UNSETTLED",
  7: "PENDING_RISK_REVIEW",
  8: "PENDING_SETTLEMENT",
  9: "IN_GRACE_PERIOD",
  100: "PENDING_CLOSURE",
  101: "CLOSED",
};

export class MetaApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly isAuthError: boolean,
  ) {
    super(message);
    this.name = "MetaApiError";
  }
}

/**
 * 로그인한 사용자의 access token으로 접근 가능한 광고계정 전체를 조회한다.
 * 페이지네이션을 따라가며 모든 계정을 수집한다.
 */
export async function fetchAdAccounts(accessToken: string): Promise<AdAccount[]> {
  const fields =
    "account_id,name,account_status,currency,business{id,name},amount_spent,spend_cap";
  let url: string | null =
    `${GRAPH_BASE}/${apiVersion()}/me/adaccounts?` +
    new URLSearchParams({ fields, limit: "100" }).toString();

  const accounts: AdAccount[] = [];

  while (url) {
    const res: Response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text();
      // 190: 토큰 만료/무효, 102: 세션 오류
      const isAuthError =
        res.status === 401 || /"code":\s*(190|102)/.test(body);
      throw new MetaApiError(
        `Graph API ${res.status}: ${body}`,
        res.status,
        isAuthError,
      );
    }
    const json = await res.json();
    for (const a of json.data ?? []) {
      accounts.push({
        id: a.account_id,
        name: a.name ?? "",
        business: a.business?.name ?? "",
        status: STATUS_MAP[a.account_status] ?? String(a.account_status),
        currency: a.currency ?? "",
        spendCap: a.spend_cap ?? null,
        amountSpent: a.amount_spent ?? null,
      });
    }
    url = json.paging?.next ?? null;
  }
  return accounts;
}
