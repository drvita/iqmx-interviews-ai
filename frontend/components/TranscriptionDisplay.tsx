"use client";

import React from "react";
import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function TranscriptionDisplay() {
  const { transcription, status } = useDebugDashboard();

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl flex flex-col h-[400px] shadow-md space-y-3 text-zinc-900 dark:text-zinc-50">
      <h2 className="text-sm font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
        <span>✍️ Transcription Result</span>
        {status === "transcribing" && (
          <span className="text-xs text-sky-500 dark:text-sky-400 font-medium animate-pulse flex items-center gap-1">
            Transcribing audio...
          </span>
        )}
      </h2>
      <textarea
        readOnly
        value={transcription}
        placeholder={status === "recording" ? "Recording... Your transcription will appear here when you stop recording." : "Transcriptions processed by Gemini will appear here."}
        className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-zinc-300 dark:focus:border-zinc-700 rounded-xl p-4 text-zinc-800 dark:text-zinc-200 text-sm leading-relaxed placeholder-zinc-400 dark:placeholder-zinc-650 resize-none outline-none font-sans"
      />
    </div>
  );
}
