"use client";

import React from "react";

export default function TechnicalExplanation() {
  return (
    <section className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/80 p-6 rounded-2xl shadow-sm space-y-4 text-zinc-900 dark:text-zinc-50">
      <h2 className="text-base font-bold text-zinc-800 dark:text-zinc-200">How does the technology work?</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm text-zinc-650 dark:text-zinc-400">
        <div className="space-y-1">
          <h3 className="font-semibold text-zinc-800 dark:text-zinc-300">1. Chunked Capture</h3>
          <p className="text-xs leading-relaxed">
            The browser captures the client microphone input and emits compressed binary chunks in <code>audio/webm</code> every 250 milliseconds.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className="font-semibold text-zinc-800 dark:text-zinc-300">2. WebSocket Connection</h3>
          <p className="text-xs leading-relaxed">
            These chunks are streamed in real-time through a continuous bi-directional WebSocket to the FastAPI backend, where they accumulate in memory.
          </p>
        </div>
        <div className="space-y-1">
          <h3 className="font-semibold text-zinc-800 dark:text-zinc-300">3. Multimodal Transcription</h3>
          <p className="text-xs leading-relaxed">
            When <code>DONE</code> is sent, the backend forwards the raw audio bytes directly to <strong>Gemini 2.0 Flash</strong> for fast transcription without heavy local models.
          </p>
        </div>
      </div>
    </section>
  );
}
