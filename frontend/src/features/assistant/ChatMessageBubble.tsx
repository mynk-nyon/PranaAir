"use client";

import React from "react";
import { Bot, User } from "lucide-react";
import type { AssistantChatResponse } from "@/types/prana";

export interface ChatTurnItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload?: AssistantChatResponse;
}

/** Renders a single user or structured grounded assistant message safely as text. */
export function ChatMessageBubble({ message }: { message: ChatTurnItem }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <Bot className="h-4 w-4" aria-hidden="true" />
        </div>
      )}

      <div
        className={`max-w-3xl rounded-2xl p-4 text-xs leading-relaxed ${
          isUser
            ? "bg-emerald-600 text-white"
            : "border border-slate-200 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>

        {message.payload && (
          <div className="mt-3 space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
            {message.payload.structured_response.key_takeaways.length > 0 && (
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Key Takeaways</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {message.payload.structured_response.key_takeaways.map((t, idx) => (
                    <li key={idx}>{t}</li>
                  ))}
                </ul>
              </div>
            )}

            {message.payload.structured_response.recommended_actions.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {message.payload.structured_response.recommended_actions.map((card, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      {card.pillar}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{card.action}</p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{card.rationale}</p>
                    <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-400">Caveat: {card.caveat}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {message.payload.structured_response.cited_data_points.map((pt, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {pt}
                </span>
              ))}
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              <strong>Engine:</strong>{" "}
              {message.payload.provider_used === "gemini" ? "Google Gemini" : "Deterministic Fallback"} (
              {message.payload.model_name}) • <strong>Uncertainty:</strong>{" "}
              {message.payload.structured_response.uncertainty_note}
            </p>
          </div>
        )}
      </div>

      {isUser && (
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <User className="h-4 w-4" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
