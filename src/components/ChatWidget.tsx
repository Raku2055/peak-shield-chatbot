"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Phone,
  RotateCcw,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  COMPANY_INFO,
  STARTER_PROMPTS,
  WELCOME_MESSAGE,
} from "@/lib/knowledge-base";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content: WELCOME_MESSAGE,
  },
];

/** Render plain text with lightweight bold (**text**), phone, and email links. */
function FormattedMessage({
  text,
  isUser,
}: {
  text: string;
  isUser: boolean;
}) {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\(720\)\s*555-0192|hello@peakshieldroofing\.com)/gi;
  const lines = text.split("\n");

  return (
    <div className="space-y-1.5 text-[14.5px] leading-[1.55] break-words">
      {lines.map((line, lineIdx) => {
        const parts = line.split(tokenRegex);
        return (
          <p key={lineIdx} className={line.trim() === "" ? "h-1.5" : ""}>
            {parts.map((part, partIdx) => {
              if (!part) return null;

              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={partIdx} className="font-semibold">
                    {part.slice(2, -2)}
                  </strong>
                );
              }

              if (/^\(720\)\s*555-0192$/i.test(part)) {
                return (
                  <a
                    key={partIdx}
                    href={COMPANY_INFO.phoneHref}
                    className={`font-semibold underline underline-offset-2 ${
                      isUser
                        ? "text-white"
                        : "text-[#e8640c] hover:text-[#d35707]"
                    }`}
                  >
                    {part}
                  </a>
                );
              }

              if (part.toLowerCase() === COMPANY_INFO.email) {
                return (
                  <a
                    key={partIdx}
                    href={COMPANY_INFO.emailHref}
                    className={`font-semibold underline underline-offset-2 ${
                      isUser
                        ? "text-white"
                        : "text-[#e8640c] hover:text-[#d35707]"
                    }`}
                  >
                    {part}
                  </a>
                );
              }

              return <React.Fragment key={partIdx}>{part}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatWidget() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const hasUserSpoken = messages.some((m) => m.role === "user");

  async function sendMessage(rawText?: string) {
    const trimmed = (rawText ?? input).trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setErrorBanner(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        const errMsg =
          data.error ||
          "Something went wrong. Please try again or call (720) 555-0192.";
        setErrorBanner(errMsg);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
        },
      ]);
    } catch {
      setErrorBanner(
        "Network error reaching the assistant. Please try again or call (720) 555-0192."
      );
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleReset() {
    setMessages(INITIAL_MESSAGES);
    setInput("");
    setErrorBanner(null);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f5f7fa]">
      {/* Branded Navy Header matching Peak Shield Roofing */}
      <header className="flex shrink-0 items-center justify-between bg-[#1b2d4f] px-4 py-3.5 text-white shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8640c] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[15px] font-bold tracking-tight text-white">
                {COMPANY_INFO.assistantName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/90">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Online
              </span>
            </div>
            <p className="truncate text-[12px] text-white/75">
              Denver’s #1 Rated Roofing • 4.9★ (2,400+ Roofs)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={COMPANY_INFO.phoneHref}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#e8640c] px-3 py-1.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#d35707]"
            title="Call Peak Shield Roofing"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>{COMPANY_INFO.phoneDisplay}</span>
          </a>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset conversation"
            title="Start a new chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Message Stream */}
      <main className="chat-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        <div className="mx-auto flex max-w-2xl flex-col gap-3.5">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? "rounded-br-sm bg-[#1b2d4f] text-white shadow-sm"
                      : "rounded-bl-sm border border-[#1b2d4f]/10 bg-white text-[#1a1a1a] shadow-[0_2px_8px_rgba(0,0,0,0.05)]"
                  }`}
                >
                  <FormattedMessage text={msg.content} isUser={isUser} />
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#1b2d4f]/10 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#e8640c] [animation-delay:-0.25s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#e8640c] [animation-delay:-0.12s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#e8640c]" />
              </div>
            </div>
          )}

          {errorBanner && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              {errorBanner}
            </div>
          )}

          {/* Starter Prompt Suggestions */}
          {!hasUserSpoken && !isLoading && (
            <div className="pt-1">
              <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#4a5568]">
                <Sparkles className="h-3.5 w-3.5 text-[#e8640c]" />
                <span>Common Questions</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-[#1b2d4f]/15 bg-white px-3 py-2 text-left text-[13px] font-medium text-[#1b2d4f] shadow-xs transition-all hover:border-[#e8640c] hover:text-[#e8640c] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>
      </main>

      {/* Input Composer */}
      <footer className="shrink-0 border-t border-[#1b2d4f]/10 bg-white px-3.5 py-3 sm:px-5">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-end gap-2 rounded-xl border border-[#1b2d4f]/15 bg-[#f5f7fa] p-1.5 focus-within:border-[#e8640c] focus-within:bg-white transition-colors">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about free inspections, storm repair, or roofing..."
              disabled={isLoading}
              className="max-h-28 min-h-[38px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[14px] text-[#1a1a1a] placeholder:text-[#4a5568]/75 focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => void sendMessage()}
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8640c] text-white transition-colors hover:bg-[#d35707] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <SendHorizontal className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-[#4a5568]">
            <span>24/7 Emergency Line: {COMPANY_INFO.phoneDisplay}</span>
            <span>Peak Shield Roofing • Denver, CO</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
