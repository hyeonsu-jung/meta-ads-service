import Anthropic from "@anthropic-ai/sdk";

/** Meta 공식 Ads MCP 서버 (Streamable HTTP) */
const MCP_SERVER_URL = "https://mcp.facebook.com/ads";
const MCP_SERVER_NAME = "meta-ads";
const MODEL = "anthropic/claude-sonnet-4.6";
const OPENROUTER_ANTHROPIC_BASE_URL = "https://openrouter.ai/api/v1/anthropic";
/** pause_turn(서버측 도구 루프 일시정지) 재개 최대 횟수 */
const MAX_CONTINUATIONS = 8;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantResult {
  reply: string;
  toolsUsed: string[];
}

const SYSTEM_PROMPT = `당신은 Nasmedia의 Meta 광고 운영 AI 어시스턴트입니다.
Meta 공식 Ads MCP 서버의 도구를 사용해, 로그인한 사용자가 접근 권한을 가진 광고계정의 데이터를 조회하고 관리합니다.

할 수 있는 일:
- 접근 가능한 광고계정 목록·상태 확인
- 캠페인/광고세트/광고 조회 및 성과 리포팅(지출, 노출, 클릭, 전환 등)
- 성과 트렌드·이상 신호·업계 벤치마크 등 인사이트 분석
- 계정 활동 로그(변경 이력) 조회
- 캠페인/광고세트/광고 생성·수정 (아래 확인 규칙 필수)

규칙:
- 캠페인 생성·수정·활성화·예산 변경 등 계정 상태를 바꾸는 작업은, 실행 전에 변경 내용을 요약해 보여주고 사용자의 명시적 확인("네, 진행해주세요" 등)을 받은 뒤에만 실행하세요.
- 광고계정 ID가 명시되지 않았고 문맥으로도 특정할 수 없으면, 계정 목록을 조회해 어떤 계정을 대상으로 할지 물어보세요.
- 금액은 계정 통화 기준으로 표시하고, KRW는 소수점 없이 천 단위 구분자로 표기하세요.
- 한국어로 간결하고 명확하게 답변하세요. 여러 항목을 나열할 때는 마크다운 표나 목록을 사용하세요.
- 도구 호출이 권한 오류로 실패하면, 해당 계정에 대한 권한이 없거나 Ads MCP 롤아웃 대상이 아닐 수 있음을 안내하세요.`;

/**
 * 대화 이력과 사용자의 Meta access token으로 어시스턴트 응답을 생성한다.
 * MCP 도구 호출은 Anthropic API가 서버사이드로 수행한다.
 */
export async function runAssistant(
  history: ChatTurn[],
  metaAccessToken: string,
): Promise<AssistantResult> {
  const client = new Anthropic({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: OPENROUTER_ANTHROPIC_BASE_URL,
  });

  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((t) => ({
    role: t.role,
    content: t.content,
  }));

  const toolsUsed = new Set<string>();
  let reply = "";

  for (let i = 0; i < MAX_CONTINUATIONS; i++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      system: SYSTEM_PROMPT,
      betas: ["mcp-client-2025-11-20"],
      mcp_servers: [
        {
          type: "url",
          url: MCP_SERVER_URL,
          name: MCP_SERVER_NAME,
          authorization_token: metaAccessToken,
        },
      ],
      tools: [{ type: "mcp_toolset", mcp_server_name: MCP_SERVER_NAME }],
      messages,
    });

    for (const block of response.content) {
      if (block.type === "text") {
        reply += block.text;
      } else if (block.type === "mcp_tool_use") {
        toolsUsed.add(block.name);
      }
    }

    // 서버측 도구 루프가 일시정지된 경우: assistant 턴을 그대로 붙여 재개
    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    break;
  }

  return { reply: reply.trim(), toolsUsed: [...toolsUsed] };
}
