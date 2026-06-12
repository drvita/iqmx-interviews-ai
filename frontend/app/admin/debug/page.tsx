"use client";

import React from "react";
import { DebugDashboardProvider, useDebugDashboard } from "@/context/DebugDashboardContext";
import MicrophonePermissionState from "@/components/MicrophonePermissionState";
import InterviewSelector from "@/components/InterviewSelector";
import VideoRecorder from "@/components/VideoRecorder";
import TranscriptionDisplay from "@/components/TranscriptionDisplay";
import DebugLogsDisplay from "@/components/DebugLogsDisplay";
import AiResponseDisplay from "@/components/AiResponseDisplay";
import TechnicalExplanation from "@/components/TechnicalExplanation";
import { useTranslation } from "@/context/LanguageContext";

function DashboardContent() {
  const { t } = useTranslation();
  const { permissionStatus, status, statusMessage } = useDebugDashboard();

  if (permissionStatus !== "granted") {
    return <MicrophonePermissionState />;
  }

  const getStatusBadge = () => {
    switch (status) {
      case "idle":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{t("Inactive")}</span>;
      case "connecting":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 dark:text-amber-400 animate-pulse">{t("Connecting...")}</span>;
      case "connected":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 animate-pulse">{t("Connected (Ready)")}</span>;
      case "starting_record":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/10 text-violet-600 dark:text-violet-400 animate-pulse">{t("Starting Mic...")}</span>;
      case "recording":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 animate-pulse">{t("Recording & Streaming")}</span>;
      case "transcribing":
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 animate-pulse">{t("Processing...")}</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header aligned with Recruiter UI layout */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800 space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {t("Debug Room")}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {t("Conduct live interactive voice assessments, stream audio, and inspect real-time AI behavior.")}
          </p>
        </div>
        <div className="flex flex-col items-end space-y-1">
          <div className="flex items-center space-x-3">
            <span className="text-xs text-zinc-500 font-mono">{t("Connection Status:")}</span>
            {getStatusBadge()}
          </div>
          {statusMessage && (
            <p className="text-xs text-zinc-500 font-mono max-w-xs text-right truncate">
              {t("API: {message}").replace("{message}", statusMessage)}
            </p>
          )}
        </div>
      </div>

      {/* Top Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <InterviewSelector />
        <VideoRecorder />
      </div>

      {/* Displays Grid - 3 panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TranscriptionDisplay />
        <AiResponseDisplay />
        <DebugLogsDisplay />
      </div>

      {/* Footer Technical Explanation */}
      <TechnicalExplanation />
    </div>
  );
}

export default function Home() {
  return (
    <DebugDashboardProvider>
      <DashboardContent />
    </DebugDashboardProvider>
  );
}
