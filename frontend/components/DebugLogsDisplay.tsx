"use client";

import React, { useEffect, useRef } from "react";
import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function DebugLogsDisplay() {
  const { logs } = useDebugDashboard();
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl flex flex-col h-[400px] shadow-md space-y-3 text-zinc-900 dark:text-zinc-50">
      <h2 className="text-sm font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400">
        💻 Operation Logs (Debug Logs)
      </h2>
      <div
        ref={logContainerRef}
        className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 overflow-y-auto font-mono text-xs text-zinc-700 dark:text-zinc-300 space-y-2 select-text"
      >
        {logs.length === 0 ? (
          <div className="text-zinc-400 dark:text-zinc-700 italic select-none">
            No operation logs at this moment. Start recording to see the flow.
          </div>
        ) : (
          logs.map((log, index) => {
            let colorClass = "text-zinc-500 dark:text-zinc-450";
            if (log.includes("[ERROR]")) colorClass = "text-rose-600 dark:text-rose-400";
            if (log.includes("[STREAM]")) colorClass = "text-violet-600 dark:text-violet-400";
            if (log.includes("RECEIVED") || log.includes("RECIBIDO")) colorClass = "text-cyan-600 dark:text-cyan-400";
            if (log.includes("GRANTED") || log.includes("CONCEDIDO") || log.includes("success") || log.includes("éxito")) {
              colorClass = "text-emerald-600 dark:text-emerald-400";
            }
            
            return (
              <div key={index} className={`${colorClass} break-all leading-relaxed`}>
                {log}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
