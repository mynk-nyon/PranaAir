"use client";

import React, { useRef, useState } from "react";
import { Bot, Send, ShieldCheck, Sparkles, User } from "lucide-react";
import { ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import { PROFILE_LABELS } from "@/lib/aqiStyles";
import type { AssistantChatResponse } from "@/types/prana";

interface ChatTurnItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload?: AssistantChatResponse;
}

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
    const userMsg: ChatTurnItem = {
      id: `u-${seqRef.current}`,
      role: "user",
      content: trimmed,
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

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
      const assistantMsg: ChatTurnItem = {
        id: `a-${seqRef.current}`,
        role: "assistant",
        content: response.structured_response.answer,
        payload: response,
      };
      setMessages((prev) => [...prev, assistantMsg]);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="space-y-5">
      {/* Assistant Header */}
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
              <p className="text-xs text-slate-500 dark:text-slate-400">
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

        {/* Starter Prompts */}
        <div className="mt-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={sending}
              onClick={() => void sendPrompt(prompt)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50/60 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-emerald-700"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </section>

      {error && <ErrorBanner title="Assistant request failed" message={error} />}

      {/* Conversation Thread */}
      <section
        aria-label="Environmental assistant conversation"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Ask a question above or select a starter prompt. Every answer is grounded in live Open-Meteo readings,
            your household profile, and deterministic impact calculations.
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div
                  className={`max-w-3xl rounded-2xl p-4 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-200 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {msg.payload && (
                    <div className="mt-3 space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      {msg.payload.structured_response.key_takeaways.length > 0 && (
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">Key Takeaways</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {msg.payload.structured_response.key_takeaways.map((t, idx) => (
                              <li key={idx}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {msg.payload.structured_response.recommended_actions.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {msg.payload.structured_response.recommended_actions.map((card, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
                            >
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                                {card.pillar}
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{card.action}</p>
                              <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{card.rationale}</p>
                              <p className="mt-1 text-[10px] text-slate-500">Caveat: {card.caveat}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {msg.payload.structured_response.cited_data_points.map((pt, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {pt}
                          </span>
                        ))}
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        <strong>Engine:</strong>{" "}
                        {msg.payload.provider_used === "gemini" ? "Google Gemini" : "Deterministic Fallback"} (
                        {msg.payload.model_name}) • <strong>Uncertainty:</strong>{" "}
                        {msg.payload.structured_response.uncertainty_note}
                      </p>
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Bot className="h-4 w-4 animate-pulse motion-reduce:animate-none text-emerald-600" aria-hidden="true" />
                <span>Ground-checking live Open-Meteo readings and generating structured guidance...</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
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
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
