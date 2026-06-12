"use client";

import React, { useEffect, useRef } from "react";
import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function VideoRecorder() {
  const {
    status,
    connectSession,
    startRecording,
    stopRecording,
    resetTest,
    clearAll,
    isSpeaking,
    mediaStream,
  } = useDebugDashboard();

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [mediaStream]);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl flex flex-col justify-between shadow-md text-zinc-900 dark:text-zinc-50">
      <div>
        <h2 className="text-sm font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
          <span>📹</span> Video Controls
        </h2>

        {/* Video Preview Frame */}
        <div className="relative aspect-video bg-zinc-950 rounded-xl overflow-hidden mt-4 border border-zinc-200 dark:border-zinc-800 shadow-inner flex items-center justify-center">
          {mediaStream ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]" // mirror effect
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-500 space-y-2">
              <span className="text-3xl">📹</span>
              <p className="text-xs">Camera feed inactive. Connect to activate.</p>
            </div>
          )}

          {/* Recording Badge overlay */}
          {status === "recording" && (
            <div className="absolute top-3 right-3 bg-rose-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 animate-pulse shadow-sm">
              <span className="w-2 h-2 bg-white rounded-full"></span>
              REC
            </div>
          )}
        </div>
      </div>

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
            Connecting & Opening Cam...
          </button>
        )}

        {status === "connected" && (
          <button
            onClick={startRecording}
            disabled={isSpeaking}
            className="col-span-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {isSpeaking ? "🗣️ Interviewer is Speaking..." : "📹 Record Video Response"}
          </button>
        )}

        {status === "starting_record" && (
          <button
            disabled
            className="col-span-2 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-not-allowed"
          >
            <div className="w-4 h-4 rounded-full border-2 border-indigo-700/50 border-t-indigo-500 animate-spin" />
            Preparing Camera...
          </button>
        )}

        {status === "recording" && (
          <button
            onClick={stopRecording}
            className="col-span-2 py-3 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span className="w-2.5 h-2.5 bg-white rounded-full animate-ping"></span>
            Stop & Send Video Response
          </button>
        )}

        {status === "transcribing" && (
          <button
            disabled
            className="col-span-2 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-not-allowed"
          >
            <div className="w-4 h-4 rounded-full border-2 border-zinc-500/50 border-t-zinc-400 animate-spin" />
            Processing video...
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
