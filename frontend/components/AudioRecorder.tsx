"use client";

import React from "react";
import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function AudioRecorder() {
  const { status, connectSession, startRecording, stopRecording, resetTest, clearAll, isSpeaking } = useDebugDashboard();

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl flex flex-col justify-between shadow-md text-zinc-900 dark:text-zinc-50">
      <h2 className="text-sm font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
        <span>⚙️</span> Recording Controls
      </h2>
      <div className="grid grid-cols-2 gap-3 mt-4">
        {status === "idle" && (
          <button
            onClick={connectSession}
            className="col-span-2 py-3 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-950 font-semibold rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            🔌 Connect & Start Interview
          </button>
        )}
        
        {status === "connecting" && (
          <button
            disabled
            className="col-span-2 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-not-allowed"
          >
            <div className="w-4 h-4 rounded-full border-2 border-indigo-700/50 border-t-indigo-500 animate-spin" />
            Connecting...
          </button>
        )}

        {status === "connected" && (
          <button
            onClick={startRecording}
            disabled={isSpeaking}
            className="col-span-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {isSpeaking ? "🗣️ Interviewer is Speaking..." : "🎙️ Start Recording / Speak"}
          </button>
        )}

        {status === "starting_record" && (
          <button
            disabled
            className="col-span-2 py-3 bg-zinc-105 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-not-allowed"
          >
            <div className="w-4 h-4 rounded-full border-2 border-indigo-700/50 border-t-indigo-500 animate-spin" />
            Preparing Recording...
          </button>
        )}

        {status === "recording" && (
          <button
            onClick={stopRecording}
            className="col-span-2 py-3 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span className="w-2.5 h-2.5 bg-white rounded-full animate-ping"></span>
            Stop Recording / Send
          </button>
        )}

        {status === "transcribing" && (
          <button
            disabled
            className="col-span-2 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-not-allowed"
          >
            <div className="w-4 h-4 rounded-full border-2 border-zinc-500/50 border-t-zinc-450 animate-spin" />
            Processing response...
          </button>
        )}
        
        <button
          onClick={resetTest}
          disabled={status === "idle"}
          className="py-2 px-3 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition border border-zinc-200 dark:border-zinc-700/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Disconnect
        </button>
        <button
          onClick={clearAll}
          className="py-2 px-3 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition border border-zinc-200 dark:border-zinc-700/50 cursor-pointer"
        >
          Clear All
        </button>
      </div>
    </div>
  );
}
