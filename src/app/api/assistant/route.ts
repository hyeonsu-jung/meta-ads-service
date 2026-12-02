import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { runAssistant, type ChatTurn } from "@/lib/assistant";

/** MCP 도구 호출을 포함한 긴 응답을 허용 (Vercel Fluid Compute 기준) */
export const maxDuration = 300;

const MAX_TURNS = 40;
const MAX_CONTENT_LENGTH = 8000;

function isValidTurn(t: unknown): t is ChatTurn {
  if (typeof t !== "object" || t === null) return false;
  const turn = t as Record<string, unknown>;
  return (
    (turn.role === "user" || turn.role === "assistant") &&
    typeof turn.content === "string" &&
    turn.content.length > 0 &&
    turn.content.length <= MAX_CONTENT_LENGTH
  );
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "서버에 ANTHROPIC_API_KEY가 설정되지 않았습니다." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const rawMessages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return NextResponse.json(
      { error: "messages 배열이 필요합니다." },
      { status: 400 },
    );
  }
  const messages = rawMessages.slice(-MAX_TURNS);
  if (!messages.every(isValidTurn) || messages[messages.length - 1].role !== "user") {
    return NextResponse.json(
      { error: "메시지 형식이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  try {
    const result = await runAssistant(messages, session.accessToken, req.signal);
    return NextResponse.json(result);
  } catch (e) {
    if (req.signal.aborted || (e instanceof Error && e.name === "AbortError")) {
      return new Response(null, { status: 499 });
    }
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic 인증 실패:", e.message);
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY가 유효하지 않습니다." },
        { status: 502 },
      );
    }
    if (e instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        { error: "AI 요청이 잠시 많습니다. 잠시 후 다시 시도해 주세요." },
        { status: 429 },
      );
    }
    if (e instanceof Anthropic.APIError) {
      console.error(`Anthropic API 오류 ${e.status}:`, e.message);
      return NextResponse.json(
        { error: `AI 응답 생성에 실패했습니다. (${e.status}: ${e.message})` },
        { status: 502 },
      );
    }
    console.error("어시스턴트 처리 실패:", e);
    // 원인 파악을 위해 예외 종류와 메시지를 함께 반환한다 (사내 도구)
    const detail =
      e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    return NextResponse.json(
      { error: `요청 처리 중 오류가 발생했습니다. (${detail})` },
      { status: 500 },
    );
  }
}
