"use client";

import { useEffect, useRef, useState } from "react";
import AssistantMarkdown from "@/components/AssistantMarkdown";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  toolsUsed?: string[];
}

const SUGGESTIONS = [
  "접근 가능한 광고계정 목록 보여줘",
  "오리온 계정의 최근 7일 성과 요약해줘",
  "지난주에 지출이 가장 많았던 캠페인은?",
];

export default function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setLoading(true);
    setElapsedSeconds(0);
    startedAtRef.current = Date.now();
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "요청에 실패했습니다.");
      }
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: data.reply || "(응답이 비어 있습니다)",
          toolsUsed: data.toolsUsed,
        },
      ]);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setMessages(messages);
        setInput(content);
        setError("답변 생성을 중지했습니다. 질문을 수정하거나 다시 전송할 수 있습니다.");
        return;
      }
      setError(e instanceof Error ? e.message : "요청에 실패했습니다.");
      // 실패한 사용자 메시지는 입력창에 복원해 재시도할 수 있게 한다
      setMessages(messages);
      setInput(content);
    } finally {
      controllerRef.current = null;
      startedAtRef.current = null;
      setLoading(false);
    }
  }

  function stopGeneration() {
    controllerRef.current?.abort();
  }

  const loadingMessage = elapsedSeconds < 15
    ? "Meta 광고 데이터와 질문을 확인하고 있습니다. 보통 10~30초 정도 걸립니다."
    : elapsedSeconds < 60
      ? "광고 데이터를 조회하고 답변을 정리하고 있습니다. 조회 범위에 따라 1분가량 걸릴 수 있습니다."
      : "여러 광고 데이터를 분석 중입니다. 복잡한 요청은 수 분이 걸릴 수 있으며, 원하면 중지할 수 있습니다.";

  return (
    <div className="flex h-[70vh] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <p className="text-slate-400">
              무엇을 도와드릴까요? 예시를 눌러 시작해 보세요.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-600 transition hover:border-blue-400 hover:text-blue-600"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={
                m.role === "user"
                  ? "max-w-[80%] rounded-2xl rounded-br-sm bg-blue-600 px-4 py-2.5 text-sm text-white"
                  : "max-w-[85%] rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm text-slate-800"
              }
            >
              {m.role === "assistant" ? <AssistantMarkdown content={m.content} /> : <div className="whitespace-pre-wrap break-words">{m.content}</div>}
              {m.toolsUsed && m.toolsUsed.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-200 pt-2">
                  {m.toolsUsed.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3 text-sm text-slate-500">
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0ms]" />
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
              <span className="ml-1">{loadingMessage} · {elapsedSeconds}초 경과</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 border-t border-slate-200 p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={2}
          placeholder="메시지를 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"
          className="flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          전송
        </button>
        {loading && (
          <button
            type="button"
            onClick={stopGeneration}
            className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            중지
          </button>
        )}
      </form>
    </div>
  );
}
