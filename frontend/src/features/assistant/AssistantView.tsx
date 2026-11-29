"use client";

import React, { useRef, useState } from "react";
import { Bot, Send, ShieldCheck, Sparkles } from "lucide-react";
import { ErrorBanner } from "@/components/StateFeedback";
import {
  ChatMessageBubble,
  type ChatTurnItem,
} from "@/features/assistant/ChatMessageBubble";
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import { PROFILE_LABELS } from "@/lib/aqiStyles";

const STARTER_PROMPTS = [
  "What is the safest time today for my household to go outdoors or ventilate windows?",
  "Should I take the Metro or drive/ride my own vehicle today, considering both CO₂ and lung exposure?",
  "How should I optimize indoor air quality tonight with or without a HEPA purifier?",
  "Explain my current Sustainability Tracker CO₂ and fuel savings.",
];

export function AssistantView() {
  const { location, profile, airQuality, sustainabilityInput, systemStatus } = usePranaAir();
  const [messages, setMessages] = useState<ChatTurnItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const sendPrompt = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    seqRef.current += 1;
    const userMsg: ChatTurnItem = { id: `u-${seqRef.current}`, role: "user", content: trimmed };
    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const response = await pranaApi.chatAssistant({
        message: trimmed,
        location,
        profile,
        history: historyPayload,
        sustainability_input: sustainabilityInput,
      });

      seqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${seqRef.current}`,
          role: "assistant",
          content: response.structured_response.answer,
          payload: response,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to get a response from the environmental assistant.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                PranaAir Grounded Environmental Assistant
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Context: {location.city} • Profile: {PROFILE_LABELS[profile.profile_type]} • Live PM2.5:{" "}
                {airQuality?.pollutants.find((p) => p.code === "pm2_5")?.value ?? "—"} μg/m³
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {systemStatus?.ai.gemini_configured
                ? `Primary: Gemini (${systemStatus.ai.model_name})`
                : "Deterministic Fallback Active (Set GEMINI_API_KEY for Gemini)"}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={sending}
              onClick={() => void sendPrompt(prompt)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50/60 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-emerald-700"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </section>

      {error && <ErrorBanner title="Assistant request failed" message={error} />}

      <section
        aria-label="Environmental assistant conversation"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-300">
            Ask a question above or select a starter prompt. Every answer is grounded in live Open-Meteo readings,
            your household profile, and deterministic impact calculations.
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
            {sending && (
              <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Bot className="h-4 w-4 animate-pulse motion-reduce:animate-none text-emerald-600" aria-hidden="true" />
                <span>Ground-checking live Open-Meteo readings and generating structured guidance...</span>
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800"
        >
          <label htmlFor="ai-chat-input" className="sr-only">
            Ask PranaAir Assistant
          </label>
          <input
            id="ai-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1200}
            placeholder="Ask about commute exposure, window ventilation timing, purifier settings, or CO₂ savings..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
