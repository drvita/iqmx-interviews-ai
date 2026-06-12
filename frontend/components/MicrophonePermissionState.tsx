"use client";

import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function MicrophonePermissionState() {
  const { permissionStatus, requestPermission } = useDebugDashboard();

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-12 px-4">
      <div className="w-full max-w-md bg-white border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 p-8 rounded-2xl shadow-xl text-center space-y-6">
        <div className="mx-auto w-16 h-16 bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-500 dark:text-rose-400 text-2xl animate-pulse">
          📹
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Camera & Mic Access Required</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed">
            To test real-time video/audio streaming and transcription, we need access to your system camera and microphone.
          </p>
        </div>
        <div className="bg-zinc-50 border border-zinc-200/80 dark:bg-zinc-950 dark:border-zinc-800/80 p-4 rounded-xl text-left">
          <div className="text-xs text-zinc-500 font-mono">Permission status:</div>
          <div className="text-sm font-semibold capitalize mt-1 font-mono text-zinc-700 dark:text-zinc-300">
            {permissionStatus === "checking" ? "Checking..." : permissionStatus}
          </div>
        </div>
        <button
          onClick={requestPermission}
          className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-950 font-medium rounded-xl transition duration-150 shadow-md cursor-pointer"
        >
          Grant Permission
        </button>
      </div>
    </div>
  );
}
